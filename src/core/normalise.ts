/** The model input is a square image of this many pixels per side. */
export const INPUT_SIZE = 224

/**
 * RGBA bytes (0 to 255) to RGB floats in [0, 1].
 * Drops the alpha channel and divides each channel by 255. Nothing else:
 * the model has no preprocessing layer and no mean/std or [-1, 1] scaling.
 * Values outside 0 to 255 (and NaN) are clamped first. A trailing partial pixel is ignored.
 */
export function normalisePixels(rgba: ArrayLike<number>): Float32Array {
  const pixelCount = Math.floor(rgba.length / 4)
  const out = new Float32Array(pixelCount * 3)
  for (let p = 0; p < pixelCount; p++) {
    for (let c = 0; c < 3; c++) {
      const v = rgba[p * 4 + c]
      const clamped = v > 0 ? (v < 255 ? v : 255) : 0
      out[p * 3 + c] = clamped / 255
    }
  }
  return out
}
