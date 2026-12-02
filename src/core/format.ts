import { dateLocale, type Lang } from './lang'

/**
 * Date and time of a scan, formatted for the language (en-GB or ur-PK).
 * Returns an empty string for a value that is not a valid time. Never throws.
 */
export function formatDate(timeMs: number, lang: Lang): string {
  try {
    const date = new Date(timeMs)
    if (Number.isNaN(date.getTime())) return ''
    return new Intl.DateTimeFormat(dateLocale(lang), { dateStyle: 'medium', timeStyle: 'short' }).format(date)
  } catch {
    return ''
  }
}

/**
 * Confidence (0 to 1) as a whole-number percentage string, for example 0.924 gives "92%".
 * Rounds DOWN, so a result is never shown as more certain than it is (0.9996 gives "99%", not "100%").
 * Values outside [0, 1] and NaN are clamped.
 */
export function formatPercent(confidence: number): string {
  const value = Number.isNaN(confidence) ? 0 : Math.min(1, Math.max(0, confidence))
  return `${Math.floor(value * 100)}%`
}
