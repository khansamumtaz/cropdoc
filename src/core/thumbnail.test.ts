import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { fitWithin } from './thumbnail'

const side = fc.integer({ min: 1, max: 20000 })
const max = fc.integer({ min: 1, max: 512 })

describe('fitWithin', () => {
  it('keeps both sides between 1 and max', () => {
    fc.assert(
      fc.property(side, side, max, (w, h, m) => {
        const r = fitWithin(w, h, m)
        expect(Number.isInteger(r.width) && Number.isInteger(r.height)).toBe(true)
        expect(r.width).toBeGreaterThanOrEqual(1)
        expect(r.height).toBeGreaterThanOrEqual(1)
        expect(r.width).toBeLessThanOrEqual(m)
        expect(r.height).toBeLessThanOrEqual(m)
      }),
    )
  })

  it('makes the longer side exactly max when the image is larger than max', () => {
    fc.assert(
      fc.property(side, side, max, (w, h, m) => {
        fc.pre(Math.max(w, h) > m)
        const r = fitWithin(w, h, m)
        expect(Math.max(r.width, r.height)).toBe(m)
        // The longer side stays the longer (or equal) side.
        if (w > h) expect(r.width).toBeGreaterThanOrEqual(r.height)
        if (h > w) expect(r.height).toBeGreaterThanOrEqual(r.width)
      }),
    )
  })

  it('never scales up', () => {
    fc.assert(
      fc.property(side, side, max, (w, h, m) => {
        fc.pre(Math.max(w, h) <= m)
        expect(fitWithin(w, h, m)).toEqual({ width: w, height: h })
      }),
    )
  })

  it('handles bad input without throwing', () => {
    for (const [w, h] of [[0, 5], [5, 0], [-1, 3], [Number.NaN, 4], [4, Number.POSITIVE_INFINITY]]) {
      const r = fitWithin(w, h, 96)
      expect(r.width).toBeGreaterThanOrEqual(1)
      expect(r.height).toBeGreaterThanOrEqual(1)
    }
  })
})
