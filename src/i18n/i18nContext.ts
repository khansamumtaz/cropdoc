import { createContext, useContext } from 'react'
import type { Lang } from '../core/lang'
import type { LabelNames } from './labelNames'
import type { Strings } from './strings'

export interface I18nValue {
  lang: Lang
  /** UI text in the current language. */
  t: Strings
  setLang: (lang: Lang) => void
  /** Crop and disease names for a class label, in the current language. */
  names: (label: string) => LabelNames
  /** Date and time formatted for the current language. */
  date: (timeMs: number) => string
}

export const I18nContext = createContext<I18nValue | null>(null)

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (value === null) throw new Error('useI18n must be used inside <I18nProvider>')
  return value
}
