import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { formatPercent } from './format'

const percent = (s: string) => Number(s.slice(0, -1))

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
