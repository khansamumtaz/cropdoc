import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { LabelMismatchError } from './labels'
import { classifyScanError } from './scanError'

describe('classifyScanError', () => {
  it('maps the three known error names and the real LabelMismatchError', () => {
    expect(classifyScanError({ name: 'ModelLoadError' })).toBe('modelLoad')
    expect(classifyScanError({ name: 'ImageLoadError' })).toBe('image')
    expect(classifyScanError(new LabelMismatchError(14, 15))).toBe('labelMismatch')
  })

  it('returns "unknown" for any other thrown value and never throws', () => {
    const known = ['LabelMismatchError', 'ModelLoadError', 'ImageLoadError']
    fc.assert(
      fc.property(fc.anything(), (value) => {
        const name = typeof value === 'object' && value !== null ? (value as { name?: unknown }).name : undefined
        fc.pre(typeof name !== 'string' || !known.includes(name))
        expect(classifyScanError(value)).toBe('unknown')
      }),
    )
    fc.assert(
      fc.property(fc.string(), (name) => {
        fc.pre(!known.includes(name))
        expect(classifyScanError(new Error('x', { cause: name }))).toBe('unknown')
        expect(classifyScanError({ name })).toBe('unknown')
      }),
    )
  })

  it('survives a value whose name getter throws', () => {
    const nasty = {
      get name(): string {
        throw new Error('boom')
      },
    }
    expect(classifyScanError(nasty)).toBe('unknown')
    expect(classifyScanError(null)).toBe('unknown')
    expect(classifyScanError(undefined)).toBe('unknown')
  })
})
