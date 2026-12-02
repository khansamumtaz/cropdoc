import { useCallback, useRef, useState } from 'react'
import { clearStoredHistory, loadHistory, persistHistory } from '../adapters/historyStorage'
import { addEntry } from '../core/history'
import type { HistoryEntry } from '../core/types'

/**
 * The scan history (latest 20, newest first), kept in localStorage.
 * If storage is blocked or full the app keeps working with the history in memory.
 */
export function useHistory() {
  const [entries, setEntries] = useState<HistoryEntry[]>(() => loadHistory())
  const latest = useRef(entries)

  const add = useCallback((entry: HistoryEntry) => {
    const next = persistHistory(addEntry(latest.current, entry))
    latest.current = next
    setEntries(next)
  }, [])

  const clear = useCallback(() => {
    clearStoredHistory()
    latest.current = []
    setEntries([])
  }, [])

  return { entries, add, clear }
}
