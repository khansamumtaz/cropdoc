import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { CONFIDENCE_THRESHOLD } from './confidence'
import { MAX_HISTORY, addEntry, createEntry, parseHistory } from './history'
import type { HistoryEntry } from './types'

const entry: fc.Arbitrary<HistoryEntry> = fc.record({
  id: fc.string({ minLength: 1 }),
  label: fc.string(),
  confidence: fc.double({ min: CONFIDENCE_THRESHOLD, max: 1, noNaN: true }),
  thumb: fc.string().map((s) => `data:image/jpeg;base64,${s}`),
  at: fc.integer({ min: 0, max: 4_102_444_800_000 }),
})

function addAll(entries: HistoryEntry[]): HistoryEntry[] {
  return entries.reduce<HistoryEntry[]>((history, e) => addEntry(history, e), [])
}

describe('addEntry', () => {
  it('keeps at most 20 entries', () => {
    expect(MAX_HISTORY).toBe(20)
    fc.assert(
      fc.property(fc.array(entry, { maxLength: 60 }), (entries) => {
        expect(addAll(entries).length).toBeLessThanOrEqual(20)
        expect(addAll(entries).length).toBe(Math.min(entries.length, 20))
      }),
    )
  })

  it('puts the newest entry first and keeps the last 20 added, newest first', () => {
    fc.assert(
      fc.property(fc.array(entry, { minLength: 1, maxLength: 60 }), (entries) => {
        const history = addAll(entries)
        expect(history[0]).toEqual(entries[entries.length - 1])
        expect(history).toEqual(entries.slice(-20).reverse())
      }),
    )
  })

  it('drops the oldest entry when a 21st is added', () => {
    const make = (n: number): HistoryEntry => ({ id: `id${n}`, label: 'x', confidence: 0.9, thumb: 'data:image/jpeg;base64,', at: n })
    const full = addAll(Array.from({ length: 20 }, (_, i) => make(i)))
    const next = addEntry(full, make(20))
    expect(next).toHaveLength(20)
    expect(next[0].id).toBe('id20')
    expect(next.map((e) => e.id)).not.toContain('id0')
    expect(next[19].id).toBe('id1')
  })

  it('does not change the history it was given', () => {
    fc.assert(
      fc.property(fc.array(entry, { maxLength: 25 }), entry, (history, e) => {
        const copy = structuredClone(history)
        addEntry(history, e)
        expect(history).toEqual(copy)
      }),
    )
  })
})

describe('createEntry', () => {
  const nonce = fc.stringMatching(/^[a-z0-9]{1,8}$/)
  const prediction = fc.record({ label: fc.string(), confidence: fc.double({ min: CONFIDENCE_THRESHOLD, max: 1, noNaN: true }) })
  const at = fc.integer({ min: 0, max: 4_102_444_800_000 })
  const thumb = fc.string().map((s) => `data:image/jpeg;base64,${s}`)

  it('copies the prediction, thumbnail and time, and makes a non-empty id', () => {
    fc.assert(
      fc.property(prediction, thumb, at, nonce, (p, th, t, n) => {
        const e = createEntry(p, th, t, n)
        expect(e).toMatchObject({ label: p.label, confidence: p.confidence, thumb: th, at: t })
        expect(e.id).not.toBe('')
      }),
    )
  })

  it('makes an entry that survives saving and reading back', () => {
    fc.assert(
      fc.property(prediction, thumb, at, nonce, (p, th, t, n) => {
        const e = createEntry(p, th, t, n)
        expect(parseHistory(JSON.stringify([e]))).toEqual([e])
      }),
    )
  })

  it('gives different ids to different scans', () => {
    fc.assert(
      fc.property(prediction, thumb, at, at, nonce, nonce, (p, th, t1, t2, n1, n2) => {
        fc.pre(t1 !== t2 || n1 !== n2)
        expect(createEntry(p, th, t1, n1).id).not.toBe(createEntry(p, th, t2, n2).id)
      }),
    )
  })
})

describe('parseHistory', () => {
  it('round-trips a saved history through JSON', () => {
    fc.assert(
      fc.property(fc.array(entry, { maxLength: 20 }), (history) => {
        expect(parseHistory(JSON.stringify(history))).toEqual(history)
      }),
    )
  })

  it('returns an empty history for null and for anything that is not a list, and never throws', () => {
    expect(parseHistory(null)).toEqual([])
    for (const raw of ['', 'not json', '{}', '42', '"x"', 'null', 'true', '{"id":"a"}', '[', '[}']) {
      expect(parseHistory(raw)).toEqual([])
    }
    fc.assert(
      fc.property(fc.string(), (raw) => {
        const result = parseHistory(raw)
        expect(Array.isArray(result)).toBe(true)
        expect(result.length).toBeLessThanOrEqual(20)
      }),
    )
  })

  it('returns only well-formed entries, whatever JSON it is given', () => {
    fc.assert(
      fc.property(fc.jsonValue(), (value) => {
        for (const e of parseHistory(JSON.stringify(value))) {
          expect(typeof e.id).toBe('string')
          expect(e.confidence).toBeGreaterThanOrEqual(CONFIDENCE_THRESHOLD)
          expect(e.thumb.startsWith('data:image/')).toBe(true)
          expect(Number.isFinite(e.at)).toBe(true)
        }
      }),
    )
  })

  it('drops bad entries, keeps the good ones in order, and never keeps a result below 70%', () => {
    const good = (id: string): HistoryEntry => ({ id, label: 'Tomato___Late_blight', confidence: 0.9, thumb: 'data:image/jpeg;base64,AA', at: 1 })
    const raw = JSON.stringify([
      good('a'),
      { ...good('low'), confidence: 0.69 },
      { ...good('web'), thumb: 'https://example.com/leaf.jpg' },
      { ...good('nan'), at: 'yesterday' },
      { ...good('noid'), id: '' },
      null,
      7,
      good('b'),
    ])
    expect(parseHistory(raw).map((e) => e.id)).toEqual(['a', 'b'])
  })

  it('keeps only the first 20 entries of an oversized list', () => {
    fc.assert(
      fc.property(fc.array(entry, { minLength: 21, maxLength: 40 }), (history) => {
        expect(parseHistory(JSON.stringify(history))).toEqual(history.slice(0, 20))
      }),
    )
  })

  it('strips unknown fields from entries', () => {
    const raw = JSON.stringify([{ id: 'a', label: 'x', confidence: 0.8, thumb: 'data:image/jpeg;base64,', at: 5, extra: 'nope' }])
    expect(Object.keys(parseHistory(raw)[0]).sort()).toEqual(['at', 'confidence', 'id', 'label', 'thumb'])
  })
})
