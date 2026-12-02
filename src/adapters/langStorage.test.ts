import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { LANGS } from '../core/lang'
import { LANG_KEY, readStoredLang, storeLang } from './langStorage'

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

const brokenStorage = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('quota')
  },
}

describe('language storage', () => {
  it('remembers the chosen language', () => {
    fc.assert(
      fc.property(fc.constantFrom(...LANGS), (lang) => {
        const storage = fakeStorage()
        storeLang(lang, storage)
        expect(storage.data.get(LANG_KEY)).toBe(lang)
        expect(readStoredLang(storage)).toBe(lang)
      }),
    )
  })

  it('gives English for a missing, empty or corrupted value', () => {
    expect(readStoredLang(fakeStorage())).toBe('en')
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const lang = readStoredLang(fakeStorage({ [LANG_KEY]: raw }))
        expect(lang).toBe(raw === 'ur' ? 'ur' : 'en')
      }),
    )
  })

  it('keeps working when storage is missing or throws', () => {
    expect(readStoredLang(null)).toBe('en')
    expect(readStoredLang(brokenStorage)).toBe('en')
    expect(() => storeLang('ur', null)).not.toThrow()
    expect(() => storeLang('ur', brokenStorage)).not.toThrow()
  })
})
