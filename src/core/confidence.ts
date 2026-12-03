import { isIncurable } from '../data/classes'
import type { Decision, Prediction } from './types'

/** Below this top-1 confidence the app never shows a diagnosis. */
export const CONFIDENCE_THRESHOLD = 0.7

/** An incurable label at or above this confidence gets the Execution verdict. */
export const EXECUTION_THRESHOLD = 0.85

/**
 * The single check used everywhere. It turns a prediction into what the app shows:
 *
 * - below 0.70 (or NaN): `retake`, for every label. The result has no label, so a diagnosis cannot be shown for it.
 * - an incurable label at 0.85 or higher: `execution`.
 * - an incurable label from 0.70 up to (not including) 0.85: a normal `diagnosis` with `confirmWithOfficer: true`.
 * - any other label at 0.70 or higher: a normal `diagnosis`.
 *
 * A label that is not incurable never gets `execution`.
 */
export function decide(prediction: Prediction): Decision {
  const { confidence } = prediction
  if (!(confidence >= CONFIDENCE_THRESHOLD)) {
    return { kind: 'retake', confidence }
  }
  if (!isIncurable(prediction.label)) {
    return { kind: 'diagnosis', prediction, confirmWithOfficer: false }
  }
  return confidence >= EXECUTION_THRESHOLD
    ? { kind: 'execution', prediction }
    : { kind: 'diagnosis', prediction, confirmWithOfficer: true }
}
