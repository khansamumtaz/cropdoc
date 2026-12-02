import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { DEFAULT_LANG, LANGS, dateLocale, langAttributes, parseLang } from './lang'

describe('parseLang', () => {
  it('gives a valid language for any input and never throws', () => {
    fc.assert(
      fc.property(fc.anything(), (raw) => {
        expect(LANGS).toContain(parseLang(raw))
      }),
    )
  })

  it('returns Urdu only for exactly "ur"', () => {
    fc.assert(
      fc.property(fc.string(), (raw) => {
        expect(parseLang(raw) === 'ur').toBe(raw === 'ur')
      }),
    )
    expect(parseLang('ur')).toBe('ur')
    expect(parseLang('en')).toBe('en')
    expect(parseLang(null)).toBe(DEFAULT_LANG)
    expect(parseLang(undefined)).toBe(DEFAULT_LANG)
    expect(parseLang('UR')).toBe('en')
  })

  it('round-trips with the stored value', () => {
    for (const lang of LANGS) expect(parseLang(lang)).toBe(lang)
  })
})

describe('langAttributes', () => {
  it('uses right-to-left for Urdu and left-to-right for English', () => {
    expect(langAttributes('ur')).toEqual({ lang: 'ur', dir: 'rtl' })
    expect(langAttributes('en')).toEqual({ lang: 'en', dir: 'ltr' })
  })

  it('always keeps the language it was given', () => {
    fc.assert(
      fc.property(fc.constantFrom(...LANGS), (lang) => {
        expect(langAttributes(lang).lang).toBe(lang)
        expect(['ltr', 'rtl']).toContain(langAttributes(lang).dir)
      }),
    )
  })
})

describe('dateLocale', () => {
  it('uses ur-PK for Urdu and en-GB for English', () => {
    expect(dateLocale('ur')).toBe('ur-PK')
    expect(dateLocale('en')).toBe('en-GB')
  })
})
