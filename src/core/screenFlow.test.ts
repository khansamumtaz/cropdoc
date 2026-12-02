import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { decide } from './confidence'
import { SCAN_ERROR_KINDS } from './scanError'
import { INITIAL_SCREEN, nextScreen, type Screen, type ScanEvent } from './screenFlow'

const prediction = fc.record({
  label: fc.string(),
  confidence: fc.double({ min: 0, max: 1, noNaN: true }),
})
const event: fc.Arbitrary<ScanEvent> = fc.oneof(
  fc.constant<ScanEvent>({ type: 'photoChosen' }),
  prediction.map<ScanEvent>((p) => ({ type: 'scanDone', decision: decide(p) })),
  fc.constantFrom(...SCAN_ERROR_KINDS).map<ScanEvent>((kind) => ({ type: 'scanFailed', kind })),
  fc.constant<ScanEvent>({ type: 'backToHome' }),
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
    expect(done).toEqual({ name: 'diagnosis', prediction: p })
    expect(nextScreen(done, { type: 'backToHome' })).toEqual({ name: 'home' })
  })

  it('only reaches diagnosis, retake and error from loading', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), (events) => {
        for (const { before, after } of run(events)) {
          if (after.name !== before.name && ['diagnosis', 'retake', 'error'].includes(after.name)) {
            expect(before.name).toBe('loading')
          }
        }
      }),
    )
  })

  it('only shows a diagnosis for a prediction with confidence 0.70 or higher', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), (events) => {
        for (const { after } of run(events)) {
          if (after.name === 'diagnosis') expect(after.prediction.confidence).toBeGreaterThanOrEqual(0.7)
        }
      }),
    )
  })

  it('shows retake, with no label and no prediction, for any confidence below 0.70', () => {
    fc.assert(
      fc.property(prediction, (p) => {
        fc.pre(p.confidence < 0.7)
        const after = nextScreen({ name: 'loading' }, { type: 'scanDone', decision: decide(p) })
        expect(after).toEqual({ name: 'retake' })
        expect(Object.keys(after)).toEqual(['name'])
      }),
    )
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
  })

  it('always returns to home from diagnosis, retake and error', () => {
    const screens: Screen[] = [
      { name: 'diagnosis', prediction: { label: 'x', confidence: 0.8 } },
      { name: 'retake' },
      { name: 'error', kind: 'modelLoad' },
    ]
    for (const s of screens) expect(nextScreen(s, { type: 'backToHome' })).toEqual({ name: 'home' })
  })

  it('turns a failed scan into an error screen with the same kind', () => {
    fc.assert(
      fc.property(fc.constantFrom(...SCAN_ERROR_KINDS), (kind) => {
        expect(nextScreen({ name: 'loading' }, { type: 'scanFailed', kind })).toEqual({ name: 'error', kind })
      }),
    )
  })
})
