import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { parseLabel } from '../core/labels'
import { CLASS_LABELS } from '../data/classes'
import { displayNamesEn, LABEL_NAMES_EN } from './labelNames.en'

const anyLabel = fc.constantFrom(...CLASS_LABELS)

describe('LABEL_NAMES_EN', () => {
  it('has a name for every one of the 15 labels and no others', () => {
    expect(Object.keys(LABEL_NAMES_EN).sort()).toEqual([...CLASS_LABELS].sort())
  })

  it('shows "Healthy" exactly for the healthy classes', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        expect(displayNamesEn(label).disease === 'Healthy').toBe(parseLabel(label)!.isHealthy)
      }),
    )
  })

  it('uses one display name per crop, and never the raw label key', () => {
    const crops = new Map<string, Set<string>>()
    for (const label of CLASS_LABELS) {
      const key = parseLabel(label)!.crop
      crops.set(key, (crops.get(key) ?? new Set()).add(displayNamesEn(label).crop))
    }
    expect(Object.fromEntries([...crops].map(([k, v]) => [k, [...v]]))).toEqual({
      'Pepper,_bell': ['Pepper'],
      Potato: ['Potato'],
      Tomato: ['Tomato'],
    })
    for (const label of CLASS_LABELS) {
      const { crop, disease } = displayNamesEn(label)
      expect(crop).not.toMatch(/[_,]/)
      expect(disease).not.toMatch(/_/)
    }
  })
})

describe('displayNamesEn', () => {
  it('never throws and always gives a non-empty crop and disease name', () => {
    fc.assert(
      fc.property(fc.string(), (label) => {
        const { crop, disease } = displayNamesEn(label)
        expect(crop.trim()).not.toBe('')
        expect(disease.trim()).not.toBe('')
      }),
    )
  })

  it('builds readable names for labels it does not know', () => {
    expect(displayNamesEn('Apple___Black_rot')).toEqual({ crop: 'Apple', disease: 'Black rot' })
    expect(displayNamesEn('Apple___healthy')).toEqual({ crop: 'Apple', disease: 'Healthy' })
    expect(displayNamesEn('garbage')).toEqual({ crop: 'Unknown plant', disease: 'garbage' })
    expect(displayNamesEn('__proto__').crop).toBe('Unknown plant')
  })
})
