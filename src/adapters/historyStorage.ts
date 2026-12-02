import { parseHistory } from '../core/history'
import type { HistoryEntry } from '../core/types'

export const HISTORY_KEY = 'cropdoc.history.v1'

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem'>

/** The browser's localStorage, or null where it is blocked or missing. */
function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

/** The saved history. Missing, blocked or corrupted storage gives an empty history. Never throws. */
export function loadHistory(storage: ReadableStorage | null = browserStorage()): HistoryEntry[] {
  try {
    return parseHistory(storage?.getItem(HISTORY_KEY) ?? null)
  } catch {
    return []
  }
}

/**
 * Save the history (newest first) and return what is actually kept.
 * If the write fails (for example the storage is full), the oldest entry is dropped and the write is
 * tried once more. If that also fails, the history stays in memory only: the returned list is still
 * the one to show, so the app keeps working. Never throws.
 */
export function persistHistory(
  entries: readonly HistoryEntry[],
  storage: WritableStorage | null = browserStorage(),
): HistoryEntry[] {
  const attempt = (list: readonly HistoryEntry[]): 'saved' | 'full' | 'unavailable' => {
    if (storage === null) return 'unavailable'
    try {
      storage.setItem(HISTORY_KEY, JSON.stringify(list))
      return 'saved'
    } catch (error) {
      return isQuotaError(error) ? 'full' : 'unavailable'
    }
  }
  // Only a full storage is helped by dropping the oldest entry. If storage is blocked or missing,
  // trimming would lose a scan for nothing, so the whole history stays in memory.
  if (attempt(entries) === 'full' && entries.length > 1) {
    const trimmed = entries.slice(0, -1)
    attempt(trimmed)
    return trimmed
  }
  return [...entries]
}

/** True for the "storage is full" error in Chrome, Safari and Firefox. */
export function isQuotaError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  const { name, code } = error as { name?: unknown; code?: unknown }
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22 || code === 1014
}

/** Remove the saved history. Never throws. */
export function clearStoredHistory(storage: Pick<Storage, 'removeItem'> | null = browserStorage()): void {
  try {
    storage?.removeItem(HISTORY_KEY)
  } catch {
    // Nothing to do. The in-memory history is cleared by the caller.
  }
}
