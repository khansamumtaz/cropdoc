import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CONFIDENCE_THRESHOLD, decide } from './confidence'

const confidence = fc.double({ min: 0, max: 1, noNaN: true })

describe('decide', () => {
  it('returns retake if and only if confidence < 0.70', () => {
    fc.assert(
      fc.property(fc.string(), confidence, (label, c) => {
        const d = decide({ label, confidence: c })
        expect(d.kind === 'retake').toBe(c < 0.7)
        expect(d.kind === 'diagnosis').toBe(c >= 0.7)
      }),
    )
  })

  it('never carries a label or prediction in a retake result', () => {
    fc.assert(
      fc.property(fc.string(), fc.double({ min: 0, max: 0.6999, noNaN: true }), (label, c) => {
        const d = decide({ label, confidence: c })
        expect(d.kind).toBe('retake')
        expect(Object.keys(d).sort()).toEqual(['confidence', 'kind'])
      }),
    )
  })

  it('keeps the original prediction in a diagnosis result', () => {
    fc.assert(
      fc.property(fc.string(), fc.double({ min: 0.7, max: 1, noNaN: true }), (label, c) => {
        const prediction = { label, confidence: c }
        const d = decide(prediction)
        expect(d).toEqual({ kind: 'diagnosis', prediction })
      }),
    )
  })

  it('treats exactly 0.70 as a diagnosis and just below as a retake', () => {
    expect(CONFIDENCE_THRESHOLD).toBe(0.7)
    expect(decide({ label: 'x', confidence: 0.7 }).kind).toBe('diagnosis')
    expect(decide({ label: 'x', confidence: 0.6999999 }).kind).toBe('retake')
  })

  it('treats NaN as a retake', () => {
    expect(decide({ label: 'x', confidence: Number.NaN }).kind).toBe('retake')
  })
})
