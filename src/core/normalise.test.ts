import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { INPUT_SIZE, normalisePixels } from './normalise'

/** A list of whole RGBA pixels as a flat array of numbers. */
function rgbaArray(value: fc.Arbitrary<number>) {
  return fc
    .array(value, { minLength: 0, maxLength: 400 })
    .map((a) => a.slice(0, a.length - (a.length % 4)))
}

const bytes = rgbaArray(fc.integer({ min: 0, max: 255 }))

describe('normalisePixels', () => {
  it('keeps every value within [0, 1]', () => {
    fc.assert(
      fc.property(bytes, (a) => {
        const out = normalisePixels(Uint8ClampedArray.from(a))
        for (const v of out) {
          expect(v).toBeGreaterThanOrEqual(0)
          expect(v).toBeLessThanOrEqual(1)
        }
      }),
    )
  })

  it('outputs exactly 3 values per pixel and divides by 255', () => {
    fc.assert(
      fc.property(bytes, (a) => {
        const out = normalisePixels(Uint8ClampedArray.from(a))
        expect(out).toBeInstanceOf(Float32Array)
        expect(out.length).toBe((a.length / 4) * 3)
        for (let p = 0; p < a.length / 4; p++) {
          for (let c = 0; c < 3; c++) {
            expect(out[p * 3 + c]).toBe(Math.fround(a[p * 4 + c] / 255))
          }
        }
      }),
    )
  })

  it('ignores the alpha channel', () => {
    fc.assert(
      fc.property(bytes, fc.integer({ min: 0, max: 255 }), (a, alpha) => {
        const changed = a.map((v, i) => (i % 4 === 3 ? alpha : v))
        expect(normalisePixels(changed)).toEqual(normalisePixels(a))
      }),
    )
  })

  it('clamps out-of-range values into [0, 1]', () => {
    fc.assert(
      fc.property(rgbaArray(fc.integer({ min: -1000, max: 1000 })), (a) => {
        for (const v of normalisePixels(a)) {
          expect(v).toBeGreaterThanOrEqual(0)
          expect(v).toBeLessThanOrEqual(1)
        }
      }),
    )
    expect(Array.from(normalisePixels([Number.NaN, -5, 300, 255]))).toEqual([0, 0, 1])
  })

  it('maps a 224x224 RGBA image to 150528 values', () => {
    expect(INPUT_SIZE).toBe(224)
    const rgba = new Uint8ClampedArray(INPUT_SIZE * INPUT_SIZE * 4)
    for (let i = 0; i < rgba.length; i++) rgba[i] = i % 256
    const out = normalisePixels(rgba)
    expect(out.length).toBe(224 * 224 * 3)
    expect(out.length).toBe(150528)
    expect(out.every((v) => v >= 0 && v <= 1)).toBe(true)
  })

  it('maps 0 to 0 and 255 to 1, and ignores a trailing partial pixel', () => {
    expect(Array.from(normalisePixels([0, 0, 0, 255, 255, 255, 255, 255]))).toEqual([0, 0, 0, 1, 1, 1])
    expect(normalisePixels([1, 2, 3, 4, 5, 6, 7]).length).toBe(3)
    expect(normalisePixels([]).length).toBe(0)
  })
})
