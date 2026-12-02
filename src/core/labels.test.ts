import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CLASS_LABELS } from '../data/classes'
import {
  assertLabelCount,
  LabelMismatchError,
  lookupTreatment,
  parseLabel,
  parseLabelsJson,
} from './labels'
import type { TreatmentEntry } from './types'

const anyLabel = fc.constantFrom(...CLASS_LABELS)

describe('CLASS_LABELS', () => {
  it('has the 15 real PlantVillage strings with unique values', () => {
    expect(CLASS_LABELS).toHaveLength(15)
    expect(new Set(CLASS_LABELS).size).toBe(15)
    expect(CLASS_LABELS).toContain('Pepper,_bell___Bacterial_spot')
    expect(CLASS_LABELS).toContain('Tomato___Spider_mites Two-spotted_spider_mite')
  })
})

describe('parseLabel', () => {
  it('parses all 15 labels and splits back into the original string', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        const parsed = parseLabel(label)
        expect(parsed).not.toBeNull()
        expect(`${parsed!.crop}___${parsed!.condition}`).toBe(label)
        expect(['Pepper,_bell', 'Potato', 'Tomato']).toContain(parsed!.crop)
      }),
    )
  })

  it('finds exactly 3 healthy classes, one per crop', () => {
    const parsed = CLASS_LABELS.map((l) => parseLabel(l)!)
    const healthy = parsed.filter((p) => p.isHealthy)
    expect(healthy.map((p) => p.crop).sort()).toEqual(['Pepper,_bell', 'Potato', 'Tomato'])
    expect(parsed.filter((p) => p.crop === 'Tomato')).toHaveLength(10)
    expect(parsed.filter((p) => p.crop === 'Potato')).toHaveLength(3)
    expect(parsed.filter((p) => p.crop === 'Pepper,_bell')).toHaveLength(2)
  })

  it('keeps the comma crop name and the space in the spider mites condition', () => {
    expect(parseLabel('Pepper,_bell___Bacterial_spot')).toEqual({
      crop: 'Pepper,_bell',
      condition: 'Bacterial_spot',
      isHealthy: false,
    })
    expect(parseLabel('Tomato___Spider_mites Two-spotted_spider_mite')).toEqual({
      crop: 'Tomato',
      condition: 'Spider_mites Two-spotted_spider_mite',
      isHealthy: false,
    })
  })

  it('splits on the first "___" only', () => {
    const crop = fc.stringMatching(/^[A-Za-z0-9,]{1,10}$/)
    fc.assert(
      fc.property(crop, fc.string({ minLength: 1 }), (c, cond) => {
        expect(parseLabel(`${c}___${cond}`)).toEqual({
          crop: c,
          condition: cond,
          isHealthy: cond.toLowerCase() === 'healthy',
        })
      }),
    )
  })

  it('never throws and only returns a result that joins back to the input', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const parsed = parseLabel(s)
        if (parsed !== null) {
          expect(`${parsed.crop}___${parsed.condition}`).toBe(s)
          expect(parsed.crop).not.toBe('')
          expect(parsed.condition).not.toBe('')
        }
      }),
    )
  })

  it('returns null for labels without a usable separator', () => {
    for (const bad of ['', 'Tomato', 'Tomato__healthy', '___healthy', 'Tomato___', 'unknown']) {
      expect(parseLabel(bad)).toBeNull()
    }
  })
})

describe('lookupTreatment', () => {
  const entry: TreatmentEntry = {
    en: { steps: ['a'], officer: 'o' },
    ur: { steps: ['b'], officer: 'p' },
  }
  const table = { 'Tomato___Late_blight': entry }

  it('returns the entry for a known label and null for anything else', () => {
    expect(lookupTreatment('Tomato___Late_blight', table)).toBe(entry)
    expect(lookupTreatment('Tomato___healthy', table)).toBeNull()
  })

  it('never throws, never returns inherited properties, and is null for unknown strings', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        const result = lookupTreatment(s, table)
        expect(result).toBe(s === 'Tomato___Late_blight' ? entry : null)
      }),
    )
    for (const key of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
      expect(lookupTreatment(key, table)).toBeNull()
    }
  })
})

describe('parseLabelsJson', () => {
  it('keeps any non-empty list of non-empty strings, in the same order', () => {
    fc.assert(
      fc.property(fc.array(fc.string({ minLength: 1 }), { minLength: 1 }), (list) => {
        expect(parseLabelsJson(list)).toEqual(list)
      }),
    )
    expect(parseLabelsJson([...CLASS_LABELS])).toEqual([...CLASS_LABELS])
  })

  it('returns null for anything that is not such a list, and never throws', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        const result = parseLabelsJson(raw)
        if (result !== null) {
          expect(Array.isArray(raw)).toBe(true)
          expect(result.length).toBeGreaterThan(0)
          expect(result.every((s) => typeof s === 'string' && s !== '')).toBe(true)
        }
      }),
    )
    for (const bad of [null, undefined, {}, 'a', 5, [], [''], ['a', 1], ['a', null]]) {
      expect(parseLabelsJson(bad)).toBeNull()
    }
  })
})

describe('assertLabelCount', () => {
  it('throws if and only if the two lengths differ', () => {
    fc.assert(
      fc.property(fc.nat(1000), fc.nat(1000), (a, b) => {
        if (a === b) {
          expect(() => assertLabelCount(a, b)).not.toThrow()
        } else {
          expect(() => assertLabelCount(a, b)).toThrow(LabelMismatchError)
        }
      }),
    )
  })

  it('reports both lengths in the error', () => {
    try {
      assertLabelCount(14, 15)
      expect.unreachable()
    } catch (e) {
      expect(e).toBeInstanceOf(LabelMismatchError)
      expect((e as LabelMismatchError).labelsLength).toBe(14)
      expect((e as LabelMismatchError).outputLength).toBe(15)
    }
  })
})
