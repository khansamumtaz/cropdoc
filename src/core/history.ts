import { CONFIDENCE_THRESHOLD } from './confidence'
import type { HistoryEntry, Prediction } from './types'

/** The history keeps only the most recent scans. */
export const MAX_HISTORY = 20

/**
 * Build a history entry from a diagnosis. `nonce` is a short random string, so two scans in the
 * same millisecond still get different ids. Only call this for a diagnosis (confidence 0.70 or higher).
 */
export function createEntry(prediction: Prediction, thumb: string, at: number, nonce: string): HistoryEntry {
  return {
    id: `${Math.trunc(at).toString(36)}-${nonce}`,
    label: prediction.label,
    confidence: prediction.confidence,
    thumb,
    at,
  }
}

/**
 * Add one scan. The newest entry goes first and only the latest 20 are kept.
 * Returns a new array and leaves the input unchanged.
 */
export function addEntry(history: readonly HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  return [entry, ...history].slice(0, MAX_HISTORY)
}

function isValidEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false
  const e = value as Record<string, unknown>
  return (
    typeof e.id === 'string' &&
    e.id !== '' &&
    typeof e.label === 'string' &&
    typeof e.confidence === 'number' &&
    Number.isFinite(e.confidence) &&
    // Only diagnoses are saved, so a stored entry below the threshold is corrupt and must never be shown.
    e.confidence >= CONFIDENCE_THRESHOLD &&
    e.confidence <= 1 &&
    typeof e.thumb === 'string' &&
    // The thumbnail is a local data URL. Anything else (for example a web address) is refused.
    e.thumb.startsWith('data:image/') &&
    typeof e.at === 'number' &&
    Number.isFinite(e.at)
  )
}

/**
 * Read the stored history. Anything that is not a list gives an empty history.
 * Entries with the wrong shape are dropped, the stored order is kept, and at most 20 are returned.
 * Never throws.
 */
export function parseHistory(raw: string | null): HistoryEntry[] {
  if (raw === null) return []
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(value)) return []
  return value
    .filter(isValidEntry)
    .map(({ id, label, confidence, thumb, at }) => ({ id, label, confidence, thumb, at }))
    .slice(0, MAX_HISTORY)
}
