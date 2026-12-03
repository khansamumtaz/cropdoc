/** One top-1 model result. `confidence` is a softmax probability in [0, 1]. */
export interface Prediction {
  label: string
  confidence: number
}

/**
 * Same interface for the real model and the mock.
 * `pixels` is a normalised Float32Array of length 224 * 224 * 3, values in [0, 1].
 */
export interface Predictor {
  readonly kind: 'tfjs' | 'mock'
  load(): Promise<void>
  predict(pixels: Float32Array): Promise<Prediction>
}

/**
 * What to show for one prediction (see `decide`).
 * A retake result carries no label, so the UI cannot show a diagnosis for it.
 * `confirmWithOfficer` is true for an incurable label that is not sure enough for the Execution verdict:
 * the Diagnosis then tells the user to confirm with an agriculture officer before removing the plant.
 */
export type Decision =
  | { kind: 'diagnosis'; prediction: Prediction; confirmWithOfficer: boolean }
  | { kind: 'execution'; prediction: Prediction }
  | { kind: 'retake'; confidence: number }

export interface ParsedLabel {
  crop: string
  condition: string
  isHealthy: boolean
}

/** Treatment text in one language. `officer` is the final line, present on disease entries only. */
export interface TreatmentText {
  steps: string[]
  officer?: string
}

export interface TreatmentEntry {
  en: TreatmentText
  ur: TreatmentText
}

export interface HistoryEntry {
  id: string
  label: string
  confidence: number
  /** Small JPEG data URL (about 96 px). */
  thumb: string
  /** Unix time in milliseconds. */
  at: number
}
