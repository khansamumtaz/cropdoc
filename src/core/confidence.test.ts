import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CLASS_LABELS, INCURABLE_LABELS, isIncurable } from '../data/classes'
import { CONFIDENCE_THRESHOLD, EXECUTION_THRESHOLD, decide } from './confidence'

const confidence = fc.double({ min: 0, max: 1, noNaN: true })
const realLabel = fc.constantFrom(...CLASS_LABELS)
const incurableLabel = fc.constantFrom(...INCURABLE_LABELS)
const curableLabel = fc.constantFrom(...CLASS_LABELS.filter((l) => !isIncurable(l)))
/** Any of the 15 real labels, or an arbitrary string (which can be an unknown label). */
const anyLabel = fc.oneof(realLabel, fc.string())

describe('thresholds', () => {
  it('are 0.70 and 0.85, each one constant', () => {
    expect(CONFIDENCE_THRESHOLD).toBe(0.7)
    expect(EXECUTION_THRESHOLD).toBe(0.85)
    expect(EXECUTION_THRESHOLD).toBeGreaterThan(CONFIDENCE_THRESHOLD)
  })
})

describe('decide: retake', () => {
  it('returns retake if and only if confidence < 0.70, for every label', () => {
    fc.assert(
      fc.property(anyLabel, confidence, (label, c) => {
        expect(decide({ label, confidence: c }).kind === 'retake').toBe(c < 0.7)
      }),
    )
  })

  it('never carries a label or prediction in a retake result, even for an incurable label', () => {
    fc.assert(
      fc.property(anyLabel, fc.double({ min: 0, max: 0.6999, noNaN: true }), (label, c) => {
        const d = decide({ label, confidence: c })
        expect(d.kind).toBe('retake')
        expect(Object.keys(d).sort()).toEqual(['confidence', 'kind'])
        expect(JSON.stringify(d)).not.toContain('label')
      }),
    )
    fc.assert(
      fc.property(incurableLabel, fc.double({ min: 0, max: 0.6999, noNaN: true }), (label, c) => {
        const d = decide({ label, confidence: c })
        expect(d).toEqual({ kind: 'retake', confidence: c })
      }),
    )
  })

  it('treats NaN as a retake', () => {
    expect(decide({ label: 'x', confidence: Number.NaN }).kind).toBe('retake')
    expect(decide({ label: INCURABLE_LABELS[0], confidence: Number.NaN }).kind).toBe('retake')
  })
})

describe('decide: execution', () => {
  it('shows the execution verdict if and only if the label is incurable and confidence >= 0.85', () => {
    fc.assert(
      fc.property(realLabel, confidence, (label, c) => {
        const shown = decide({ label, confidence: c }).kind === 'execution'
        expect(shown).toBe(isIncurable(label) && c >= EXECUTION_THRESHOLD)
      }),
    )
  })

  it('never gives the execution verdict to a label that is not incurable, at any confidence', () => {
    fc.assert(
      fc.property(fc.oneof(curableLabel, fc.string().filter((s) => !isIncurable(s))), confidence, (label, c) => {
        expect(decide({ label, confidence: c }).kind).not.toBe('execution')
      }),
    )
  })

  it('keeps the original prediction in the execution result', () => {
    fc.assert(
      fc.property(incurableLabel, fc.double({ min: 0.85, max: 1, noNaN: true }), (label, c) => {
        const prediction = { label, confidence: c }
        expect(decide(prediction)).toEqual({ kind: 'execution', prediction })
      }),
    )
  })
})

describe('decide: diagnosis', () => {
  it('shows a normal diagnosis, with no extra line, for a curable label at 0.70 or higher', () => {
    fc.assert(
      fc.property(fc.oneof(curableLabel, fc.string().filter((s) => !isIncurable(s))), fc.double({ min: 0.7, max: 1, noNaN: true }), (label, c) => {
        const prediction = { label, confidence: c }
        expect(decide(prediction)).toEqual({ kind: 'diagnosis', prediction, confirmWithOfficer: false })
      }),
    )
  })

  it('shows a diagnosis with the "confirm with an officer" line for an incurable label from 0.70 up to 0.85', () => {
    fc.assert(
      fc.property(incurableLabel, fc.double({ min: 0.7, max: 0.8499999, noNaN: true }), (label, c) => {
        const prediction = { label, confidence: c }
        expect(decide(prediction)).toEqual({ kind: 'diagnosis', prediction, confirmWithOfficer: true })
      }),
    )
  })

  it('shows exactly one of retake, diagnosis or execution for any label and confidence', () => {
    fc.assert(
      fc.property(anyLabel, confidence, (label, c) => {
        const d = decide({ label, confidence: c })
        expect(['retake', 'diagnosis', 'execution']).toContain(d.kind)
        // Only the "confirm" line can differ between two diagnoses, and only for incurable labels.
        if (d.kind === 'diagnosis') expect(d.confirmWithOfficer).toBe(isIncurable(label))
      }),
    )
  })
})

describe('decide: the edges', () => {
  const mosaic = INCURABLE_LABELS[0]
  const curl = INCURABLE_LABELS[1]
  const blight = 'Tomato___Late_blight'

  it('uses >= at both thresholds', () => {
    expect(decide({ label: blight, confidence: 0.7 }).kind).toBe('diagnosis')
    expect(decide({ label: blight, confidence: 0.6999999 }).kind).toBe('retake')
    expect(decide({ label: mosaic, confidence: 0.85 }).kind).toBe('execution')
    expect(decide({ label: curl, confidence: 0.85 }).kind).toBe('execution')
    expect(decide({ label: mosaic, confidence: 0.8499999 })).toMatchObject({ kind: 'diagnosis', confirmWithOfficer: true })
    expect(decide({ label: mosaic, confidence: 0.7 })).toMatchObject({ kind: 'diagnosis', confirmWithOfficer: true })
    expect(decide({ label: mosaic, confidence: 0.6999999 })).toEqual({ kind: 'retake', confidence: 0.6999999 })
    expect(decide({ label: mosaic, confidence: 1 }).kind).toBe('execution')
  })

  it('never gives a high-confidence curable disease the execution verdict', () => {
    for (const label of CLASS_LABELS.filter((l) => !isIncurable(l))) {
      expect(decide({ label, confidence: 1 }).kind).toBe('diagnosis')
    }
  })
})
