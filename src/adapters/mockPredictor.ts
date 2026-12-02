import { parseLabel } from '../core/labels'
import type { Prediction, Predictor } from '../core/types'
import { CLASS_LABELS } from '../data/classes'

export type MockScenario = 'disease' | 'healthy' | 'low'

/** Canned confidence for each scenario. `low` is below the 0.70 threshold. */
export const MOCK_CONFIDENCE: Record<MockScenario, number> = {
  disease: 0.92,
  healthy: 0.88,
  low: 0.41,
}

const SCENARIOS: MockScenario[] = ['disease', 'healthy', 'low']
const DISEASE_LABELS = CLASS_LABELS.filter((l) => !parseLabel(l)!.isHealthy)
const HEALTHY_LABELS = CLASS_LABELS.filter((l) => parseLabel(l)!.isHealthy)

/** Small deterministic hash of up to 64 evenly spaced values (FNV-1a style). */
export function hashPixels(pixels: ArrayLike<number>): number {
  let h = 0x811c9dc5
  const samples = Math.min(64, pixels.length)
  const step = samples === 0 ? 1 : pixels.length / samples
  for (let i = 0; i < samples; i++) {
    const v = Math.round(pixels[Math.floor(i * step)] * 255) & 0xff
    h = Math.imul(h ^ v, 0x01000193) >>> 0
  }
  return h ^ pixels.length
}

/**
 * Read `?mock=disease|healthy|low` from a URL query string, to force one scenario while testing
 * demo mode by hand. Returns null for anything else. Never throws.
 */
export function parseMockScenario(search: string): MockScenario | null {
  const value = new URLSearchParams(search).get('mock')
  return value !== null && (SCENARIOS as string[]).includes(value) ? (value as MockScenario) : null
}

/**
 * Stand-in for the real model. Same interface, deterministic for a given input.
 * Without a forced scenario, the pixels pick one of three canned results:
 * high-confidence disease, high-confidence healthy, or low confidence.
 */
export class MockPredictor implements Predictor {
  readonly kind = 'mock'
  private forced: MockScenario | null = null

  /** Force one scenario (tests and manual checks). Pass null to go back to picking from pixels. */
  setScenario(scenario: MockScenario | null): void {
    this.forced = scenario
  }

  load(): Promise<void> {
    return Promise.resolve()
  }

  predict(pixels: Float32Array): Promise<Prediction> {
    const hash = hashPixels(pixels) >>> 0
    const scenario = this.forced ?? SCENARIOS[hash % SCENARIOS.length]
    const pool = scenario === 'healthy' ? HEALTHY_LABELS : DISEASE_LABELS
    const label = pool[Math.floor(hash / SCENARIOS.length) % pool.length]
    return Promise.resolve({ label, confidence: MOCK_CONFIDENCE[scenario] })
  }
}
