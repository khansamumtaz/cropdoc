import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { LANGS } from '../core/lang'
import { MOODS } from '../core/leafyMood'
import { parseLabel } from '../core/labels'
import { CLASS_LABELS } from '../data/classes'
import { displayNames, LABEL_NAMES } from './labelNames'
import { LEAFY_TITLE_KEYS } from './leafyTitles'
import { STRINGS } from './strings'

const ARABIC_SCRIPT = /[\u0600-\u06FF]/
const keys = Object.keys(STRINGS.en)
const anyLabel = fc.constantFrom(...CLASS_LABELS)

describe('UI strings', () => {
  it('has the same keys in English and Urdu', () => {
    expect(Object.keys(STRINGS.ur).sort()).toEqual([...keys].sort())
    expect(keys.length).toBeGreaterThan(40)
  })

  it('has a non-empty value for every key in every language', () => {
    for (const lang of LANGS) {
      for (const key of keys) {
        const value = (STRINGS[lang] as Record<string, string>)[key]
        expect(typeof value, `${lang}.${key}`).toBe('string')
        expect(value.trim(), `${lang}.${key}`).not.toBe('')
      }
    }
  })

  it('has real Urdu text, not a copy of the English, for every key', () => {
    for (const key of keys) {
      const en = (STRINGS.en as Record<string, string>)[key]
      const ur = (STRINGS.ur as Record<string, string>)[key]
      expect(ur, key).not.toBe(en)
      expect(ur, key).toMatch(ARABIC_SCRIPT)
    }
  })

  it('has English text without Urdu script, and no placeholder text', () => {
    for (const key of keys) {
      const en = (STRINGS.en as Record<string, string>)[key]
      expect(en, key).not.toMatch(ARABIC_SCRIPT)
      for (const lang of LANGS) {
        expect((STRINGS[lang] as Record<string, string>)[key], `${lang}.${key}`).not.toMatch(/todo|fixme|lorem/i)
      }
    }
  })
})

/** The wording added for the Haunted Field theme. Every key must exist in both languages. */
const HAUNTED_KEYS = [
  'ghostCurseFound',
  'ghostNoCurse',
  'ghostLiftCurse',
  'ghostMistThick',
  'ghostPastHauntings',
  'leafyHappy',
  'leafyThinking',
  'leafyCelebrating',
  'leafyConcerned',
  'leafyOops',
  'loadingPreviewAlt',
] as const

describe('Haunted Field wording', () => {
  it('has every new key in both languages with real text', () => {
    for (const key of HAUNTED_KEYS) {
      for (const lang of LANGS) {
        const value = (STRINGS[lang] as Record<string, string | undefined>)[key]
        expect(value, `${lang}.${key}`).toBeTypeOf('string')
        expect(value!.trim(), `${lang}.${key}`).not.toBe('')
      }
      expect(STRINGS.ur[key], key).toMatch(ARABIC_SCRIPT)
      expect(STRINGS.ur[key], key).not.toBe(STRINGS.en[key])
    }
  })

  it('has English ghost lines exactly as designed', () => {
    expect(STRINGS.en.ghostCurseFound).toBe('Curse detected')
    expect(STRINGS.en.ghostNoCurse).toBe('No curse found')
    expect(STRINGS.en.ghostLiftCurse).toBe('How to lift the curse')
    expect(STRINGS.en.ghostMistThick).toBe('The mist is too thick')
    expect(STRINGS.en.ghostPastHauntings).toBe('Past hauntings')
  })

  it('keeps the Urdu ghost lines friendly (no harsh word for "curse")', () => {
    for (const key of HAUNTED_KEYS) expect(STRINGS.ur[key], key).not.toContain('لعنت')
  })

  it('has an accessible title for each of Leafy\'s five moods, in both languages', () => {
    expect(Object.keys(LEAFY_TITLE_KEYS).sort()).toEqual([...MOODS].sort())
    for (const mood of MOODS) {
      for (const lang of LANGS) {
        const title = STRINGS[lang][LEAFY_TITLE_KEYS[mood]]
        expect(title.trim(), `${lang}.${mood}`).not.toBe('')
        expect(title, `${lang}.${mood}`).toContain(lang === 'en' ? 'Leafy' : 'لیفی')
      }
    }
    expect(new Set(MOODS.map((m) => STRINGS.en[LEAFY_TITLE_KEYS[m]])).size).toBe(MOODS.length)
    expect(new Set(MOODS.map((m) => STRINGS.ur[LEAFY_TITLE_KEYS[m]])).size).toBe(MOODS.length)
  })
})

/** The wording added for the Execution verdict (incurable diseases). Every key must exist in both languages. */
const EXECUTION_KEYS = [
  'executionTitle',
  'executionGhost',
  'executionSealText',
  'quarantineTitle',
  'quarantineUproot',
  'quarantineBag',
  'quarantineWash',
  'quarantineCheck',
  'confirmBeforeRemoving',
] as const

describe('Execution verdict wording', () => {
  it('has every new key in both languages, in the shared key set', () => {
    for (const key of EXECUTION_KEYS) {
      expect(keys, key).toContain(key)
      expect(Object.keys(STRINGS.ur), key).toContain(key)
      for (const lang of LANGS) {
        const value = STRINGS[lang][key]
        expect(value.trim(), `${lang}.${key}`).not.toBe('')
      }
      expect(STRINGS.ur[key], key).toMatch(ARABIC_SCRIPT)
      expect(STRINGS.en[key], key).not.toMatch(ARABIC_SCRIPT)
      expect(STRINGS.ur[key], key).not.toBe(STRINGS.en[key])
    }
  })

  it('has the English wording exactly as designed', () => {
    expect(STRINGS.en.executionTitle).toBe('Incurable: remove the plant')
    expect(STRINGS.en.executionGhost).toBe("The doctor's sentence: execution")
    expect(STRINGS.en.executionSealText).toBe('INCURABLE')
    expect(STRINGS.en.quarantineTitle).toBe('Quarantine Orders')
  })

  it('has the four quarantine orders: uproot, bag and destroy, wash hands and tools, check nearby plants', () => {
    expect(STRINGS.en.quarantineUproot.toLowerCase()).toContain('uproot')
    expect(STRINGS.en.quarantineBag.toLowerCase()).toMatch(/bag.*destroy/)
    expect(STRINGS.en.quarantineWash.toLowerCase()).toMatch(/wash.*hands.*tools/)
    expect(STRINGS.en.quarantineCheck.toLowerCase()).toMatch(/check.*nearby/)
  })

  it('asks the user to confirm with an agriculture officer before removing the plant, in both languages', () => {
    expect(STRINGS.en.confirmBeforeRemoving.toLowerCase()).toMatch(/confirm.*agriculture officer.*before.*remove/)
    expect(STRINGS.ur.confirmBeforeRemoving).toContain('زرعی افسر')
  })

  it('keeps the advice general: no chemical names and no doses', () => {
    const dose = /[0-9\u0660-\u0669\u06F0-\u06F9]\s*(ml|mg|g|kg|l|ppm|%)/i
    for (const key of EXECUTION_KEYS) {
      for (const lang of LANGS) expect(STRINGS[lang][key], `${lang}.${key}`).not.toMatch(dose)
    }
  })
})

describe('crop and disease names', () => {
  it('has a name for each of the 15 real labels in both languages, and no others', () => {
    for (const lang of LANGS) {
      expect(Object.keys(LABEL_NAMES[lang]).sort()).toEqual([...CLASS_LABELS].sort())
      fc.assert(
        fc.property(anyLabel, (label) => {
          const { crop, disease } = displayNames(label, lang)
          expect(crop.trim()).not.toBe('')
          expect(disease.trim()).not.toBe('')
          expect(crop).not.toMatch(/[_,]/)
          expect(disease).not.toMatch(/_/)
        }),
      )
    }
  })

  it('shows Pepper,_bell as "Pepper" in English and "شملہ مرچ" in Urdu', () => {
    expect(displayNames('Pepper,_bell___healthy', 'en').crop).toBe('Pepper')
    expect(displayNames('Pepper,_bell___Bacterial_spot', 'en').crop).toBe('Pepper')
    expect(displayNames('Pepper,_bell___healthy', 'ur').crop).toBe('شملہ مرچ')
    expect(displayNames('Pepper,_bell___Bacterial_spot', 'ur').crop).toBe('شملہ مرچ')
  })

  it('uses one display name per crop in each language', () => {
    for (const lang of LANGS) {
      const byCrop = new Map<string, Set<string>>()
      for (const label of CLASS_LABELS) {
        const crop = parseLabel(label)!.crop
        byCrop.set(crop, (byCrop.get(crop) ?? new Set()).add(displayNames(label, lang).crop))
      }
      expect([...byCrop.keys()].sort()).toEqual(['Pepper,_bell', 'Potato', 'Tomato'])
      for (const names of byCrop.values()) expect(names.size).toBe(1)
    }
    expect(displayNames('Potato___healthy', 'ur').crop).toBe('آلو')
    expect(displayNames('Tomato___healthy', 'ur').crop).toBe('ٹماٹر')
  })

  it('shows the translated "Healthy" for exactly the healthy classes', () => {
    for (const lang of LANGS) {
      fc.assert(
        fc.property(anyLabel, (label) => {
          expect(displayNames(label, lang).disease === STRINGS[lang].healthy).toBe(parseLabel(label)!.isHealthy)
        }),
      )
    }
  })

  it('writes Urdu names in Urdu script', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        const { crop, disease } = displayNames(label, 'ur')
        expect(crop).toMatch(ARABIC_SCRIPT)
        expect(disease).toMatch(ARABIC_SCRIPT)
      }),
    )
  })
})

describe('displayNames for unknown labels', () => {
  it('never throws and always gives a non-empty crop and disease name', () => {
    for (const lang of LANGS) {
      fc.assert(
        fc.property(fc.string(), (label) => {
          const { crop, disease } = displayNames(label, lang)
          expect(crop.trim()).not.toBe('')
          expect(disease.trim()).not.toBe('')
        }),
      )
    }
  })

  it('builds readable names for labels it does not know', () => {
    expect(displayNames('Apple___Black_rot', 'en')).toEqual({ crop: 'Apple', disease: 'Black rot' })
    expect(displayNames('Apple___healthy', 'en')).toEqual({ crop: 'Apple', disease: 'Healthy' })
    expect(displayNames('Apple___healthy', 'ur').disease).toBe('صحت مند')
    expect(displayNames('garbage', 'en')).toEqual({ crop: 'Unknown plant', disease: 'garbage' })
    expect(displayNames('__proto__', 'ur').crop).toBe('نامعلوم پودا')
    expect(displayNames('constructor', 'en').crop).toBe('Unknown plant')
  })
})
