import { INPUT_SIZE, normalisePixels } from '../core/normalise'
import { fitWithin } from '../core/thumbnail'

/** Longer side of the history thumbnail, in pixels. */
export const THUMBNAIL_SIZE = 96
const THUMBNAIL_QUALITY = 0.6

/** The chosen file is not an image, or the browser could not decode it. */
export class ImageLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'ImageLoadError'
  }
}

function createContext(width: number, height: number, willReadFrequently = false) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently })
  if (context === null) {
    throw new ImageLoadError('This browser cannot process photos.')
  }
  // Transparent areas of a PNG become white instead of black.
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  return { canvas, context }
}

/**
 * Decode a photo. `imageOrientation: 'from-image'` applies the EXIF rotation,
 * so phone photos are not rotated. The caller must call `bitmap.close()`.
 */
export async function decodeImage(file: Blob): Promise<ImageBitmap> {
  if (file.type !== '' && !file.type.startsWith('image/')) {
    throw new ImageLoadError('This file is not an image.')
  }
  if (typeof createImageBitmap !== 'function') {
    throw new ImageLoadError('This browser cannot read photos.')
  }
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (cause) {
    throw new ImageLoadError('The photo could not be read.', { cause })
  }
}

/**
 * Plain stretch to 224x224: no cropping and no padding, to match training.
 * Returns the model input: 224 * 224 * 3 floats in [0, 1].
 */
export function bitmapToPixels(bitmap: ImageBitmap): Float32Array {
  const { context } = createContext(INPUT_SIZE, INPUT_SIZE, true)
  context.drawImage(bitmap, 0, 0, INPUT_SIZE, INPUT_SIZE)
  return normalisePixels(context.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE).data)
}

/** Small JPEG data URL (longer side 96 px, aspect ratio kept) for the scan history. */
export function bitmapToThumbnail(bitmap: ImageBitmap): string {
  const { width, height } = fitWithin(bitmap.width, bitmap.height, THUMBNAIL_SIZE)
  const { canvas, context } = createContext(width, height)
  context.drawImage(bitmap, 0, 0, width, height)
  return canvas.toDataURL('image/jpeg', THUMBNAIL_QUALITY)
}

export interface ScanImage {
  /** Model input, 224 * 224 * 3 floats in [0, 1]. */
  pixels: Float32Array
  /** JPEG data URL for the history. */
  thumb: string
}

/** Decode a photo once and produce both the model input and the thumbnail. Always closes the bitmap. */
export async function loadScanImage(file: Blob): Promise<ScanImage> {
  const bitmap = await decodeImage(file)
  try {
    return { pixels: bitmapToPixels(bitmap), thumb: bitmapToThumbnail(bitmap) }
  } finally {
    bitmap.close()
  }
}
