/** The two supported languages. */
export type Lang = 'en' | 'ur'

export const LANGS: readonly Lang[] = ['en', 'ur']
export const DEFAULT_LANG: Lang = 'en'

/**
 * Turn a stored value into a language. Anything that is not exactly "en" or "ur"
 * (null, empty, garbage) gives English. Never throws.
 */
export function parseLang(raw: unknown): Lang {
  return raw === 'ur' ? 'ur' : DEFAULT_LANG
}

export interface LangAttributes {
  /** Value for `<html lang>`. */
  lang: Lang
  /** Value for `<html dir>`. Urdu is right-to-left. */
  dir: 'ltr' | 'rtl'
}

export function langAttributes(lang: Lang): LangAttributes {
  return { lang, dir: lang === 'ur' ? 'rtl' : 'ltr' }
}

/** Locale used to format dates: Pakistan Urdu or British English (day before month). */
export function dateLocale(lang: Lang): string {
  return lang === 'ur' ? 'ur-PK' : 'en-GB'
}
