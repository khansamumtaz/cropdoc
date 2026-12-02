import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { addEntry, MAX_HISTORY } from '../core/history'
import type { HistoryEntry } from '../core/types'
import { HISTORY_KEY, clearStoredHistory, isQuotaError, loadHistory, persistHistory } from './historyStorage'

const entry: fc.Arbitrary<HistoryEntry> = fc.record({
  id: fc.string({ minLength: 1 }),
  label: fc.string(),
  confidence: fc.double({ min: 0.7, max: 1, noNaN: true }),
  thumb: fc.string().map((s) => `data:image/jpeg;base64,${s}`),
  at: fc.integer({ min: 0, max: 4_102_444_800_000 }),
})
const history = fc.array(entry, { maxLength: MAX_HISTORY })

function fakeStorage(limit = Number.POSITIVE_INFINITY) {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > limit) throw new DOMException('full', 'QuotaExceededError')
      data.set(key, value)
    },
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('history storage', () => {
  it('saves and loads the same history', () => {
    fc.assert(
      fc.property(history, (list) => {
        const storage = fakeStorage()
        expect(persistHistory(list, storage)).toEqual(list)
        expect(loadHistory(storage)).toEqual(list)
      }),
    )
  })

  it('starts empty for missing, corrupted or blocked storage', () => {
    expect(loadHistory(fakeStorage())).toEqual([])
    expect(loadHistory(null)).toEqual([])
    const corrupted = fakeStorage()
    corrupted.data.set(HISTORY_KEY, '{not json')
    expect(loadHistory(corrupted)).toEqual([])
    const blocked = {
      getItem: () => {
        throw new Error('blocked')
      },
    }
    expect(loadHistory(blocked)).toEqual([])
  })

  it('drops the oldest entry and retries once when the storage is full', () => {
    fc.assert(
      fc.property(fc.array(entry, { minLength: 2, maxLength: 20 }), (list) => {
        // Room for all but the last (oldest) entry.
        const limit = JSON.stringify(list.slice(0, -1)).length
        const storage = fakeStorage(limit)
        const kept = persistHistory(list, storage)
        expect(kept).toEqual(list.slice(0, -1))
        expect(loadHistory(storage)).toEqual(list.slice(0, -1))
      }),
    )
  })

  it('keeps the newest entries in memory when the retry also fails, and never throws', () => {
    fc.assert(
      fc.property(history, (list) => {
        const kept = persistHistory(list, fakeStorage(0)) // every write fails with a quota error
        expect(kept.length).toBe(Math.max(list.length - 1, Math.min(list.length, 1)))
        expect(kept).toEqual(list.slice(0, kept.length)) // always the newest entries, in order
      }),
    )
  })

  it('keeps the whole history in memory when storage is missing or blocked (not full)', () => {
    const blocked = {
      setItem: () => {
        throw new DOMException('denied', 'SecurityError')
      },
    }
    fc.assert(
      fc.property(history, (list) => {
        expect(persistHistory(list, null)).toEqual(list)
        expect(persistHistory(list, blocked)).toEqual(list)
      }),
    )
  })

  it('recognises the storage-full error in different browsers', () => {
    expect(isQuotaError(new DOMException('x', 'QuotaExceededError'))).toBe(true)
    expect(isQuotaError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true)
    expect(isQuotaError({ code: 22 })).toBe(true)
    expect(isQuotaError(new Error('boom'))).toBe(false)
    expect(isQuotaError(null)).toBe(false)
    expect(isQuotaError('QuotaExceededError')).toBe(false)
  })

  it('keeps at most 20 entries when used with addEntry over many scans', () => {
    fc.assert(
      fc.property(fc.array(entry, { minLength: 21, maxLength: 45 }), (scans) => {
        const storage = fakeStorage()
        let current: HistoryEntry[] = loadHistory(storage)
        for (const scan of scans) current = persistHistory(addEntry(current, scan), storage)
        expect(current).toHaveLength(MAX_HISTORY)
        expect(loadHistory(storage)).toEqual(current)
        expect(current[0]).toEqual(scans[scans.length - 1])
      }),
    )
  })

  it('clears the saved history', () => {
    const storage = fakeStorage()
    persistHistory([{ id: 'a', label: 'x', confidence: 0.9, thumb: 'data:image/jpeg;base64,', at: 1 }], storage)
    clearStoredHistory(storage)
    expect(loadHistory(storage)).toEqual([])
    expect(() => clearStoredHistory(null)).not.toThrow()
  })
})
