import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CLASS_LABELS, INCURABLE_LABELS } from '../data/classes'
import { SCAN_ERROR_KINDS } from './scanError'
import { MOODS, pickMood } from './leafyMood'
import { parseLabel } from './labels'
import type { Screen } from './screenFlow'

const label = fc.oneof(fc.constantFrom(...CLASS_LABELS), fc.string())
const confidence = fc.double({ min: 0.7, max: 1, noNaN: true })

const screen: fc.Arbitrary<Screen> = fc.oneof(
  fc.constant<Screen>({ name: 'home' }),
  fc.constant<Screen>({ name: 'loading' }),
  fc.constant<Screen>({ name: 'retake' }),
  fc.constant<Screen>({ name: 'history' }),
  fc.constantFrom(...SCAN_ERROR_KINDS).map<Screen>((kind) => ({ name: 'error', kind })),
  fc.record({ label, confidence, confirmWithOfficer: fc.boolean() }).map<Screen>(({ label, confidence, confirmWithOfficer }) => ({
    name: 'diagnosis',
    prediction: { label, confidence },
    confirmWithOfficer,
  })),
  fc
    .record({ label: fc.constantFrom(...INCURABLE_LABELS), confidence: fc.double({ min: 0.85, max: 1, noNaN: true }) })
    .map<Screen>((prediction) => ({ name: 'execution', prediction })),
  fc
    .record({ id: fc.string({ minLength: 1 }), label, confidence, thumb: fc.constant('data:image/jpeg;base64,AA'), at: fc.nat() })
    .map<Screen>((entry) => ({ name: 'saved', entry })),
)

/** The label of a screen that shows a live or saved diagnosis (not the execution verdict). */
const labelOf = (s: Screen): string | null =>
  s.name === 'diagnosis' ? s.prediction.label : s.name === 'saved' ? s.entry.label : null

describe('pickMood', () => {
  it('has the five moods', () => {
    expect([...MOODS].sort()).toEqual(['celebrating', 'concerned', 'happy', 'oops', 'thinking'])
  })

  it('is total and deterministic: every screen gives one of the five moods, every time', () => {
    fc.assert(
      fc.property(screen, (s) => {
        expect(MOODS).toContain(pickMood(s))
        expect(pickMood(s)).toBe(pickMood(structuredClone(s)))
      }),
    )
  })

  it('maps each screen to its mood', () => {
    expect(pickMood({ name: 'home' })).toBe('happy')
    expect(pickMood({ name: 'history' })).toBe('happy')
    expect(pickMood({ name: 'loading' })).toBe('thinking')
    expect(pickMood({ name: 'retake' })).toBe('oops')
    for (const kind of SCAN_ERROR_KINDS) expect(pickMood({ name: 'error', kind })).toBe('oops')
  })

  it('is always concerned on the execution verdict', () => {
    for (const label of INCURABLE_LABELS) {
      expect(pickMood({ name: 'execution', prediction: { label, confidence: 0.9 } })).toBe('concerned')
    }
    fc.assert(
      fc.property(label, confidence, (l, c) => {
        // Even for a label that should never reach this screen, the mood is never happy or celebrating.
        expect(pickMood({ name: 'execution', prediction: { label: l, confidence: c } })).toBe('concerned')
      }),
    )
  })

  it('celebrates exactly the healthy results and is concerned about every other result', () => {
    fc.assert(
      fc.property(screen, (s) => {
        const l = labelOf(s)
        fc.pre(l !== null)
        const healthy = parseLabel(l!)?.isHealthy === true
        expect(pickMood(s)).toBe(healthy ? 'celebrating' : 'concerned')
      }),
    )
  })

  it('never celebrates a disease, an unknown label or the execution verdict', () => {
    fc.assert(
      fc.property(screen, (s) => {
        const l = labelOf(s)
        fc.pre(s.name === 'execution' || (l !== null && parseLabel(l)?.isHealthy !== true))
        expect(pickMood(s)).not.toBe('celebrating')
      }),
    )
    for (const l of CLASS_LABELS) {
      const isHealthy = parseLabel(l)!.isHealthy
      expect(pickMood({ name: 'diagnosis', prediction: { label: l, confidence: 0.9 }, confirmWithOfficer: false })).toBe(
        isHealthy ? 'celebrating' : 'concerned',
      )
    }
  })

  it('uses the same mood for a new diagnosis and for the saved copy of it', () => {
    fc.assert(
      fc.property(label, confidence, (l, c) => {
        const live = pickMood({ name: 'diagnosis', prediction: { label: l, confidence: c }, confirmWithOfficer: false })
        const saved = pickMood({ name: 'saved', entry: { id: 'a', label: l, confidence: c, thumb: 'data:image/jpeg;base64,AA', at: 1 } })
        expect(saved).toBe(live)
      }),
    )
  })
})
