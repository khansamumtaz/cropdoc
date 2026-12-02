import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { applyDocumentLang } from '../adapters/documentLang'
import { readStoredLang, storeLang } from '../adapters/langStorage'
import { formatDate } from '../core/format'
import type { Lang } from '../core/lang'
import { I18nContext, type I18nValue } from './i18nContext'
import { displayNames } from './labelNames'
import { STRINGS } from './strings'

interface I18nProviderProps {
  children: ReactNode
  /** Start in this language instead of reading the remembered one (used by tests). */
  initialLang?: Lang
}

/**
 * Holds the current language. Switching it re-renders every screen with no page reload,
 * sets `<html lang>` and `<html dir>` (Urdu is right-to-left), and remembers the choice in localStorage.
 */
export function I18nProvider({ children, initialLang }: I18nProviderProps) {
  const [lang, setLangState] = useState<Lang>(() => initialLang ?? readStoredLang())

  // A layout effect runs before the browser paints, so the page never flashes in the wrong direction.
  useLayoutEffect(() => {
    applyDocumentLang(lang)
  }, [lang])

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    storeLang(next)
  }, [])

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      t: STRINGS[lang],
      setLang,
      names: (label) => displayNames(label, lang),
      date: (timeMs) => formatDate(timeMs, lang),
    }),
    [lang, setLang],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
