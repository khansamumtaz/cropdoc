export interface Top1 {
  index: number
  value: number
}

/**
 * Index and value of the highest score.
 * On a tie the lowest index wins, so the result is deterministic.
 * NaN scores count as lower than any number. If every score is NaN, index 0 is returned
 * with a NaN value, which the confidence check turns into a retake.
 * Throws on an empty input.
 */
export function argmaxTop1(scores: ArrayLike<number>): Top1 {
  if (scores.length === 0) {
    throw new Error('argmaxTop1: scores must not be empty')
  }
  let bestIndex = -1
  let bestValue = Number.NaN
  for (let i = 0; i < scores.length; i++) {
    const v = scores[i]
    if (Number.isNaN(v)) continue
    if (bestIndex === -1 || v > bestValue) {
      bestIndex = i
      bestValue = v
    }
  }
  return bestIndex === -1 ? { index: 0, value: Number.NaN } : { index: bestIndex, value: bestValue }
}
