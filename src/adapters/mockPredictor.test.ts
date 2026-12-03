import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { decide } from '../core/confidence'
import { parseLabel } from '../core/labels'
import { CLASS_LABELS, isIncurable } from '../data/classes'
import { MockPredictor, parseMockScenario, type MockScenario } from './mockPredictor'

const pixels = fc
  .array(fc.double({ min: 0, max: 1, noNaN: true }), { minLength: 0, maxLength: 300 })
  .map((a) => Float32Array.from(a))
const scenario = fc.constantFrom<MockScenario>('disease', 'healthy', 'low')

describe('MockPredictor', () => {
  it('is a mock predictor and loads without a model', async () => {
    const p = new MockPredictor()
    expect(p.kind).toBe('mock')
    await expect(p.load()).resolves.toBeUndefined()
  })

  it('gives the same output for the same input', async () => {
    await fc.assert(
      fc.asyncProperty(pixels, async (px) => {
        const a = new MockPredictor()
        const b = new MockPredictor()
        expect(await a.predict(px)).toEqual(await b.predict(px))
        expect(await a.predict(px)).toEqual(await a.predict(px))
      }),
    )
  })

  it('always returns one of the 15 labels with a confidence in [0, 1]', async () => {
    await fc.assert(
      fc.asyncProperty(pixels, fc.option(scenario, { nil: null }), async (px, s) => {
        const p = new MockPredictor()
        p.setScenario(s)
        const r = await p.predict(px)
        expect(CLASS_LABELS as readonly string[]).toContain(r.label)
        expect(r.confidence).toBeGreaterThanOrEqual(0)
        expect(r.confidence).toBeLessThanOrEqual(1)
      }),
    )
  })

  it('forced scenarios give the expected decision', async () => {
    await fc.assert(
      fc.asyncProperty(pixels, async (px) => {
        const p = new MockPredictor()

        p.setScenario('disease')
        const disease = await p.predict(px)
        // A high-confidence disease is a diagnosis, or the Execution verdict when the mock picks a virus label.
        expect(decide(disease).kind).toBe(isIncurable(disease.label) ? 'execution' : 'diagnosis')
        expect(parseLabel(disease.label)!.isHealthy).toBe(false)

        p.setScenario('healthy')
        const healthy = await p.predict(px)
        expect(decide(healthy).kind).toBe('diagnosis')
        expect(parseLabel(healthy.label)!.isHealthy).toBe(true)

        p.setScenario('low')
        expect(decide(await p.predict(px)).kind).toBe('retake')
      }),
    )
  })

  it('reads a forced scenario from the "mock" query parameter', () => {
    expect(parseMockScenario('?mock=low')).toBe('low')
    expect(parseMockScenario('?a=1&mock=healthy')).toBe('healthy')
    expect(parseMockScenario('?mock=disease')).toBe('disease')
    expect(parseMockScenario('')).toBeNull()
    expect(parseMockScenario('?mock=other')).toBeNull()
    fc.assert(
      fc.property(fc.string(), (search) => {
        const result = parseMockScenario(search)
        expect(result === null || ['disease', 'healthy', 'low'].includes(result)).toBe(true)
      }),
    )
  })

  it('covers all three scenarios across different inputs', async () => {
    const p = new MockPredictor()
    const kinds = new Set<string>()
    for (let seed = 0; seed < 60; seed++) {
      const px = Float32Array.from({ length: 100 }, (_, i) => ((i * 31 + seed * 17) % 256) / 255)
      const r = await p.predict(px)
      const d = decide(r)
      kinds.add(d.kind === 'retake' ? 'low' : parseLabel(r.label)!.isHealthy ? 'healthy' : 'disease')
      if (d.kind === 'execution') expect(isIncurable(r.label)).toBe(true)
    }
    expect([...kinds].sort()).toEqual(['disease', 'healthy', 'low'])
  })
})
