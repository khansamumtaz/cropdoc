import { parseLang, type Lang } from '../core/lang'

export const LANG_KEY = 'cropdoc.lang'

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem'>

/** The browser's localStorage, or null where it is blocked or missing (private mode, old browsers). */
function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** The remembered language, or English. Never throws. */
export function readStoredLang(storage: ReadableStorage | null = browserStorage()): Lang {
  try {
    return parseLang(storage?.getItem(LANG_KEY))
  } catch {
    return parseLang(null)
  }
}

/** Remember the language. Silently does nothing if storage is blocked or full. */
export function storeLang(lang: Lang, storage: WritableStorage | null = browserStorage()): void {
  try {
    storage?.setItem(LANG_KEY, lang)
  } catch {
    // The app keeps working. The choice is just not remembered.
  }
}
