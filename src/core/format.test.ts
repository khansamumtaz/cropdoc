import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { formatDate, formatPercent } from './format'
import { LANGS } from './lang'

const percent = (s: string) => Number(s.slice(0, -1))

describe('formatDate', () => {
  it('gives a non-empty string for any valid time, in both languages', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 4_102_444_800_000 }), fc.constantFrom(...LANGS), (t, lang) => {
        expect(formatDate(t, lang).length).toBeGreaterThan(0)
      }),
    )
  })

  it('returns an empty string, and does not throw, for an invalid time', () => {
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, 1e20, -1e20]) {
      for (const lang of LANGS) expect(formatDate(bad, lang)).toBe('')
    }
  })

  it('formats English and Urdu differently', () => {
    const t = Date.UTC(2026, 11, 1, 9, 30)
    expect(formatDate(t, 'en')).not.toBe(formatDate(t, 'ur'))
    expect(formatDate(t, 'en')).toMatch(/2026/)
  })
})

describe('formatPercent', () => {
  it('gives a whole number from 0 to 100 followed by "%"', () => {
    fc.assert(
      fc.property(fc.double(), (c) => {
        const s = formatPercent(c)
        expect(s).toMatch(/^\d{1,3}%$/)
        expect(percent(s)).toBeGreaterThanOrEqual(0)
        expect(percent(s)).toBeLessThanOrEqual(100)
      }),
    )
  })

  it('shows at least 70% for every diagnosis (confidence 0.70 or higher)', () => {
    fc.assert(
      fc.property(fc.double({ min: 0.7, max: 1, noNaN: true }), (c) => {
        expect(percent(formatPercent(c))).toBeGreaterThanOrEqual(70)
      }),
    )
  })

  it('never shows more than the real confidence, and never goes down as confidence goes up', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, b) => {
        expect(percent(formatPercent(a))).toBeLessThanOrEqual(a * 100 + 1e-9)
        const [low, high] = a <= b ? [a, b] : [b, a]
        expect(percent(formatPercent(low))).toBeLessThanOrEqual(percent(formatPercent(high)))
      }),
    )
  })

  it('rounds down and handles the edges', () => {
    expect(formatPercent(0.924)).toBe('92%')
    expect(formatPercent(0.9999)).toBe('99%')
    expect(formatPercent(1)).toBe('100%')
    expect(formatPercent(0.7)).toBe('70%')
    expect(formatPercent(Number.NaN)).toBe('0%')
    expect(formatPercent(-3)).toBe('0%')
    expect(formatPercent(7)).toBe('100%')
  })
})
