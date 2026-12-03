import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { parseLabel } from '../core/labels'
import { CLASS_LABELS, INCURABLE_LABELS, isIncurable } from './classes'
import treatmentsJson from './treatments.json'

describe('INCURABLE_LABELS', () => {
  it('is exactly the two virus labels, both real classes', () => {
    expect([...INCURABLE_LABELS].sort()).toEqual(['Tomato___Tomato_Yellow_Leaf_Curl_Virus', 'Tomato___Tomato_mosaic_virus'])
    for (const label of INCURABLE_LABELS) expect(CLASS_LABELS).toContain(label)
  })

  it('never includes a healthy class', () => {
    for (const label of INCURABLE_LABELS) expect(parseLabel(label)!.isHealthy).toBe(false)
  })

  it('has a treatment entry with the "ask an officer" line, in both languages, for each label', () => {
    const table = treatmentsJson as Record<string, { en: { officer?: string }; ur: { officer?: string } }>
    for (const label of INCURABLE_LABELS) {
      expect(table[label].en.officer, label).toBeTruthy()
      expect(table[label].ur.officer, label).toBeTruthy()
    }
  })
})

describe('isIncurable', () => {
  it('is true for exactly the incurable labels among the 15 real labels', () => {
    fc.assert(
      fc.property(fc.constantFrom(...CLASS_LABELS), (label) => {
        expect(isIncurable(label)).toBe((INCURABLE_LABELS as readonly string[]).includes(label))
      }),
    )
    expect(CLASS_LABELS.filter(isIncurable)).toHaveLength(2)
  })

  it('is false for any string that is not exactly an incurable label, and never throws', () => {
    fc.assert(
      fc.property(fc.string(), (label) => {
        expect(isIncurable(label)).toBe(label === INCURABLE_LABELS[0] || label === INCURABLE_LABELS[1])
      }),
    )
  })

  it('is exact: no other case, no extra spaces, no prototype keys', () => {
    for (const label of INCURABLE_LABELS) {
      expect(isIncurable(label.toLowerCase())).toBe(false)
      expect(isIncurable(label.toUpperCase())).toBe(false)
      expect(isIncurable(` ${label}`)).toBe(false)
      expect(isIncurable(`${label} `)).toBe(false)
    }
    for (const key of ['', '__proto__', 'constructor', 'toString', 'length', '0', 'Tomato___healthy', 'Tomato___Late_blight']) {
      expect(isIncurable(key)).toBe(false)
    }
  })
})
