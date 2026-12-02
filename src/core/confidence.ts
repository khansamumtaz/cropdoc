import type { Decision, Prediction } from './types'

/** Below this top-1 confidence the app never shows a diagnosis. */
export const CONFIDENCE_THRESHOLD = 0.7

/**
 * The single confidence check used everywhere.
 * 0.70 or higher is a diagnosis. Anything lower (or NaN) is a retake.
 * The retake result has no label, so a diagnosis cannot be shown for it.
 */
export function decide(prediction: Prediction): Decision {
  return prediction.confidence >= CONFIDENCE_THRESHOLD
    ? { kind: 'diagnosis', prediction }
    : { kind: 'retake', confidence: prediction.confidence }
}
