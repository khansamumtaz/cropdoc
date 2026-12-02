import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { joinBase } from './assetUrl'

const segment = fc.stringMatching(/^[A-Za-z0-9._-]{1,8}$/)
const relPath = fc.array(segment, { minLength: 1, maxLength: 4 }).map((s) => s.join('/'))
const base = fc.oneof(
  fc.constant('/'),
  fc.constant('./'),
  fc.array(segment, { minLength: 1, maxLength: 3 }).map((s) => `/${s.join('/')}/`),
)

describe('joinBase', () => {
  it('returns base + path when the base ends with "/" and the path has no leading "/"', () => {
    fc.assert(
      fc.property(base, relPath, (b, p) => {
        expect(joinBase(b, p)).toBe(b + p)
      }),
    )
  })

  it('never produces a double slash', () => {
    fc.assert(
      fc.property(base, relPath, (b, p) => {
        expect(joinBase(b, p)).not.toContain('//')
      }),
    )
  })

  it('treats a path with leading slashes like one without', () => {
    fc.assert(
      fc.property(base, relPath, fc.integer({ min: 1, max: 3 }), (b, p, n) => {
        expect(joinBase(b, '/'.repeat(n) + p)).toBe(joinBase(b, p))
      }),
    )
  })

  it('adds the missing slash when the base has none', () => {
    expect(joinBase('/app', 'model/model.json')).toBe('/app/model/model.json')
    expect(joinBase('/', 'images/x.png')).toBe('/images/x.png')
  })
})
