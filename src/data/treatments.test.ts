import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { lookupTreatment, parseLabel } from '../core/labels'
import type { TreatmentEntry, TreatmentText } from '../core/types'
import { CLASS_LABELS } from './classes'
import treatmentsJson from './treatments.json'

const treatments: Record<string, TreatmentEntry> = treatmentsJson

const anyLabel = fc.constantFrom(...CLASS_LABELS)

function allText(t: TreatmentText): string[] {
  return t.officer === undefined ? t.steps : [...t.steps, t.officer]
}

// A number (ASCII, Arabic-Indic or Urdu digits) followed by a unit such as ml, g, kg, l, ppm or %.
const DOSE = /[0-9\u0660-\u0669\u06F0-\u06F9]\s*(ml|mg|g|kg|l|ltr|litre|liter|ppm|%)(?![a-z])/i
const BLOCKLIST = [
  'mancozeb',
  'chlorothalonil',
  'copper',
  'sulfur',
  'sulphur',
  'bleach',
  'neem',
  'imidacloprid',
  'carbendazim',
  'metalaxyl',
  'azoxystrobin',
  'bordeaux',
  'fungicide',
  'pesticide',
  'insecticide',
  'miticide',
]

describe('treatments.json', () => {
  it('has exactly one entry for each of the 15 labels', () => {
    expect(Object.keys(treatments).sort()).toEqual([...CLASS_LABELS].sort())
  })

  it('has non-empty English and Urdu steps for every label', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        const entry = lookupTreatment(label, treatments)
        expect(entry).not.toBeNull()
        for (const lang of ['en', 'ur'] as const) {
          const text = entry![lang]
          expect(text.steps.length).toBeGreaterThan(0)
          for (const line of allText(text)) expect(line.trim()).not.toBe('')
        }
      }),
    )
  })

  it('gives every disease entry an officer line in both languages and no healthy entry one', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        const entry = treatments[label]
        const healthy = parseLabel(label)!.isHealthy
        for (const lang of ['en', 'ur'] as const) {
          const officer = entry[lang].officer
          if (healthy) {
            expect(officer).toBeUndefined()
          } else {
            expect(officer).toBeTruthy()
            expect(entry[lang].steps).not.toContain(officer)
          }
        }
        if (!healthy) {
          expect(entry.en.officer).toContain('agriculture officer')
          expect(entry.ur.officer).toContain('زرعی افسر')
        }
      }),
    )
  })

  it('names no chemical and gives no dose in any text', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        for (const lang of ['en', 'ur'] as const) {
          for (const line of allText(treatments[label][lang])) {
            expect(line).not.toMatch(DOSE)
            const lower = line.toLowerCase()
            for (const word of BLOCKLIST) expect(lower).not.toContain(word)
          }
        }
      }),
    )
  })

  it('dose pattern catches typical doses and ignores plain words', () => {
    expect(DOSE.test('Use 2 ml per litre')).toBe(true)
    expect(DOSE.test('mix 5g in water')).toBe(true)
    expect(DOSE.test('apply 10%')).toBe(true)
    expect(DOSE.test('Leave enough space between plants so air can move.')).toBe(false)
  })

  it('Urdu steps contain Urdu script', () => {
    const arabicScript = /[\u0600-\u06FF]/
    fc.assert(
      fc.property(anyLabel, (label) => {
        for (const line of allText(treatments[label].ur)) expect(line).toMatch(arabicScript)
      }),
    )
  })
})
