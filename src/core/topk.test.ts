import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { argmaxTop1 } from './topk'

const scores = fc.array(fc.double({ noNaN: true }), { minLength: 1, maxLength: 60 })

describe('argmaxTop1', () => {
  it('picks an index that holds the maximum value', () => {
    fc.assert(
      fc.property(scores, (s) => {
        const { index, value } = argmaxTop1(s)
        expect(index).toBeGreaterThanOrEqual(0)
        expect(index).toBeLessThan(s.length)
        expect(value).toBe(s[index])
        expect(s.every((x) => x <= value)).toBe(true)
      }),
    )
  })

  it('picks the lowest index on ties', () => {
    fc.assert(
      fc.property(scores, (s) => {
        const { index, value } = argmaxTop1(s)
        expect(s.slice(0, index).every((x) => x < value)).toBe(true)
      }),
    )
  })

  it('is deterministic and works on typed arrays', () => {
    fc.assert(
      fc.property(scores, (s) => {
        expect(argmaxTop1(s)).toEqual(argmaxTop1(s))
        const f32 = Float32Array.from(s.map((x) => Math.fround(x)))
        const { index, value } = argmaxTop1(f32)
        expect(value).toBe(f32[index])
      }),
    )
  })

  it('ignores NaN when at least one real number exists', () => {
    const withNaN = fc
      .array(fc.oneof(fc.double({ noNaN: true }), fc.constant(Number.NaN)), { minLength: 1, maxLength: 60 })
      .filter((s) => s.some((x) => !Number.isNaN(x)))
    fc.assert(
      fc.property(withNaN, (s) => {
        const { index, value } = argmaxTop1(s)
        expect(Number.isNaN(value)).toBe(false)
        expect(s[index]).toBe(value)
        expect(s.every((x) => Number.isNaN(x) || x <= value)).toBe(true)
      }),
    )
  })

  it('throws on an empty input and handles all-NaN input', () => {
    expect(() => argmaxTop1([])).toThrow()
    const r = argmaxTop1([Number.NaN, Number.NaN])
    expect(r.index).toBe(0)
    expect(Number.isNaN(r.value)).toBe(true)
  })
})
