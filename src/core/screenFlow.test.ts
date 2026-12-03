import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CLASS_LABELS, INCURABLE_LABELS, isIncurable } from '../data/classes'
import { EXECUTION_THRESHOLD, decide } from './confidence'
import { SCAN_ERROR_KINDS } from './scanError'
import { INITIAL_SCREEN, nextScreen, type Screen, type ScanEvent } from './screenFlow'
import type { HistoryEntry } from './types'

/** Any of the 15 real labels (so the incurable ones are common), or an arbitrary string. */
const label = fc.oneof(fc.constantFrom(...CLASS_LABELS), fc.string())
const prediction = fc.record({
  label,
  confidence: fc.double({ min: 0, max: 1, noNaN: true }),
})
const savedEntry: fc.Arbitrary<HistoryEntry> = fc.record({
  id: fc.string({ minLength: 1 }),
  label: fc.string(),
  confidence: fc.double({ min: 0.7, max: 1, noNaN: true }),
  thumb: fc.constant('data:image/jpeg;base64,AA'),
  at: fc.integer({ min: 0, max: 4_102_444_800_000 }),
})
const event: fc.Arbitrary<ScanEvent> = fc.oneof(
  fc.constant<ScanEvent>({ type: 'photoChosen' }),
  prediction.map<ScanEvent>((p) => ({ type: 'scanDone', decision: decide(p) })),
  fc.constantFrom(...SCAN_ERROR_KINDS).map<ScanEvent>((kind) => ({ type: 'scanFailed', kind })),
  fc.constant<ScanEvent>({ type: 'backToHome' }),
  fc.constant<ScanEvent>({ type: 'openHistory' }),
  savedEntry.map<ScanEvent>((entry) => ({ type: 'openEntry', entry })),
  fc.constant<ScanEvent>({ type: 'closeEntry' }),
)

/** Every screen reached while applying the events, with the screen before it. */
function run(events: ScanEvent[]): { before: Screen; after: Screen }[] {
  const steps: { before: Screen; after: Screen }[] = []
  let screen = INITIAL_SCREEN
  for (const e of events) {
    const after = nextScreen(screen, e)
    steps.push({ before: screen, after })
    screen = after
  }
  return steps
}

describe('nextScreen', () => {
  it('starts on home and follows the happy path', () => {
    expect(INITIAL_SCREEN).toEqual({ name: 'home' })
    const loading = nextScreen(INITIAL_SCREEN, { type: 'photoChosen' })
    expect(loading).toEqual({ name: 'loading' })
    const p = { label: 'Tomato___Late_blight', confidence: 0.9 }
    const done = nextScreen(loading, { type: 'scanDone', decision: decide(p) })
    expect(done).toEqual({ name: 'diagnosis', prediction: p, confirmWithOfficer: false })
    expect(nextScreen(done, { type: 'backToHome' })).toEqual({ name: 'home' })
  })

  it('only reaches diagnosis, execution, retake and error from loading', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), (events) => {
        for (const { before, after } of run(events)) {
          if (after.name !== before.name && ['diagnosis', 'execution', 'retake', 'error'].includes(after.name)) {
            expect(before.name).toBe('loading')
          }
        }
      }),
    )
  })

  it('only shows a diagnosis for confidence 0.70 or higher, and the execution verdict only for an incurable label at 0.85 or higher', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), (events) => {
        for (const { after } of run(events)) {
          if (after.name === 'diagnosis') expect(after.prediction.confidence).toBeGreaterThanOrEqual(0.7)
          if (after.name === 'execution') {
            expect(isIncurable(after.prediction.label)).toBe(true)
            expect(after.prediction.confidence).toBeGreaterThanOrEqual(EXECUTION_THRESHOLD)
          }
        }
      }),
    )
  })

  it('shows retake, with no label and no prediction, for any confidence below 0.70 and any label', () => {
    fc.assert(
      fc.property(prediction, (p) => {
        fc.pre(p.confidence < 0.7)
        const after = nextScreen({ name: 'loading' }, { type: 'scanDone', decision: decide(p) })
        expect(after).toEqual({ name: 'retake' })
        expect(Object.keys(after)).toEqual(['name'])
      }),
    )
  })

  it('goes to the execution screen for an incurable label at 0.85 or higher, and to a diagnosis with the "confirm" flag below that', () => {
    for (const l of INCURABLE_LABELS) {
      const sure = { label: l, confidence: 0.9 }
      expect(nextScreen({ name: 'loading' }, { type: 'scanDone', decision: decide(sure) })).toEqual({ name: 'execution', prediction: sure })
      const unsure = { label: l, confidence: 0.75 }
      expect(nextScreen({ name: 'loading' }, { type: 'scanDone', decision: decide(unsure) })).toEqual({
        name: 'diagnosis',
        prediction: unsure,
        confirmWithOfficer: true,
      })
    }
  })

  it('ignores events that do not fit the current screen', () => {
    const p = { label: 'x', confidence: 0.9 }
    const done: ScanEvent = { type: 'scanDone', decision: decide(p) }
    const failed: ScanEvent = { type: 'scanFailed', kind: 'unknown' }
    const home: Screen = { name: 'home' }
    const loading: Screen = { name: 'loading' }
    expect(nextScreen(home, done)).toBe(home)
    expect(nextScreen(home, failed)).toBe(home)
    expect(nextScreen(loading, { type: 'photoChosen' })).toBe(loading)
    expect(nextScreen(loading, { type: 'backToHome' })).toBe(loading)
    const retake: Screen = { name: 'retake' }
    expect(nextScreen(retake, done)).toBe(retake)
    expect(nextScreen(retake, { type: 'photoChosen' })).toBe(retake)
    const execution: Screen = { name: 'execution', prediction: { label: INCURABLE_LABELS[0], confidence: 0.9 } }
    expect(nextScreen(execution, done)).toBe(execution)
    expect(nextScreen(execution, { type: 'photoChosen' })).toBe(execution)
  })

  it('always returns to home from diagnosis, execution, retake and error', () => {
    const screens: Screen[] = [
      { name: 'diagnosis', prediction: { label: 'x', confidence: 0.8 }, confirmWithOfficer: false },
      { name: 'execution', prediction: { label: INCURABLE_LABELS[1], confidence: 0.9 } },
      { name: 'retake' },
      { name: 'error', kind: 'modelLoad' },
    ]
    for (const s of screens) expect(nextScreen(s, { type: 'backToHome' })).toEqual({ name: 'home' })
  })

  it('moves between home, history and a saved entry, and back', () => {
    const saved: HistoryEntry = { id: 'a', label: 'Tomato___Late_blight', confidence: 0.9, thumb: 'data:image/jpeg;base64,AA', at: 1 }
    const history = nextScreen(INITIAL_SCREEN, { type: 'openHistory' })
    expect(history).toEqual({ name: 'history' })
    const open = nextScreen(history, { type: 'openEntry', entry: saved })
    expect(open).toEqual({ name: 'saved', entry: saved })
    expect(nextScreen(open, { type: 'closeEntry' })).toEqual({ name: 'history' })
    expect(nextScreen(history, { type: 'backToHome' })).toEqual({ name: 'home' })
    expect(nextScreen(open, { type: 'backToHome' })).toEqual({ name: 'home' })
  })

  it('opens history only from home and a saved entry only from history', () => {
    const saved: HistoryEntry = { id: 'a', label: 'x', confidence: 0.9, thumb: 'data:image/jpeg;base64,AA', at: 1 }
    const others: Screen[] = [
      { name: 'loading' },
      { name: 'retake' },
      { name: 'error', kind: 'unknown' },
      { name: 'diagnosis', prediction: { label: 'x', confidence: 0.9 }, confirmWithOfficer: false },
      { name: 'execution', prediction: { label: INCURABLE_LABELS[0], confidence: 0.9 } },
    ]
    for (const s of others) {
      expect(nextScreen(s, { type: 'openHistory' })).toBe(s)
      expect(nextScreen(s, { type: 'openEntry', entry: saved })).toBe(s)
      expect(nextScreen(s, { type: 'closeEntry' })).toBe(s)
    }
    const home: Screen = { name: 'home' }
    expect(nextScreen(home, { type: 'openEntry', entry: saved })).toBe(home)
    expect(nextScreen(home, { type: 'closeEntry' })).toBe(home)
  })

  it('never reaches a saved entry except through history', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), (events) => {
        for (const { before, after } of run(events)) {
          if (after.name === 'saved' && before.name !== 'saved') expect(before.name).toBe('history')
        }
      }),
    )
  })

  it('turns a failed scan into an error screen with the same kind', () => {
    fc.assert(
      fc.property(fc.constantFrom(...SCAN_ERROR_KINDS), (kind) => {
        expect(nextScreen({ name: 'loading' }, { type: 'scanFailed', kind })).toEqual({ name: 'error', kind })
      }),
    )
  })
})
