import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { classifyModelResponse } from './modelCheck'

const jsonType = fc.constantFrom(
  'application/json',
  'application/json; charset=utf-8',
  'Application/JSON',
  'text/json',
  'application/vnd.tfjs+json',
)
const notJsonType = fc.oneof(
  fc.constant(null),
  fc.constantFrom('', 'text/html', 'text/html; charset=utf-8', 'text/plain', 'application/octet-stream', 'application/jsonx'),
)
const okStatus = fc.integer({ min: 200, max: 299 })
const objectBody = fc.dictionary(fc.string(), fc.jsonValue()).map((o) => JSON.stringify(o))
const notObjectBody = fc.string().filter((s) => {
  try {
    const v: unknown = JSON.parse(s)
    return typeof v !== 'object' || v === null || Array.isArray(v)
  } catch {
    return true
  }
})

describe('classifyModelResponse', () => {
  it('is "missing" for 404 and 410 whatever the headers and body', () => {
    fc.assert(
      fc.property(fc.constantFrom(404, 410), fc.option(fc.string(), { nil: null }), fc.string(), (status, contentType, body) => {
        expect(classifyModelResponse({ status, contentType, body })).toBe('missing')
      }),
    )
  })

  it('is "missing" for a 2xx answer that is not JSON (the index.html fallback)', () => {
    fc.assert(
      fc.property(okStatus, notJsonType, fc.string(), (status, contentType, body) => {
        expect(classifyModelResponse({ status, contentType, body })).toBe('missing')
      }),
    )
    const html = '<!doctype html><html><body><div id="root"></div></body></html>'
    expect(classifyModelResponse({ status: 200, contentType: 'text/html', body: html })).toBe('missing')
  })

  it('is "present" for a 2xx answer with a JSON type and a JSON object body', () => {
    fc.assert(
      fc.property(okStatus, jsonType, objectBody, (status, contentType, body) => {
        expect(classifyModelResponse({ status, contentType, body })).toBe('present')
      }),
    )
  })

  it('is "error" for a JSON type with a body that is not a JSON object (broken file)', () => {
    fc.assert(
      fc.property(okStatus, jsonType, notObjectBody, (status, contentType, body) => {
        expect(classifyModelResponse({ status, contentType, body })).toBe('error')
      }),
    )
  })

  it('is "error" for any other failing status', () => {
    const failing = fc.oneof(fc.integer({ min: 100, max: 199 }), fc.integer({ min: 300, max: 599 })).filter((s) => s !== 404)
    fc.assert(
      fc.property(failing, fc.option(jsonType, { nil: null }), fc.string(), (status, contentType, body) => {
        expect(classifyModelResponse({ status, contentType, body })).toBe(status === 410 ? 'missing' : 'error')
      }),
    )
  })

  it('never throws', () => {
    fc.assert(
      fc.property(fc.integer(), fc.option(fc.string(), { nil: null }), fc.string(), (status, contentType, body) => {
        expect(['present', 'missing', 'error']).toContain(classifyModelResponse({ status, contentType, body }))
      }),
    )
  })
})
