/** What went wrong during a scan, in terms the Error screen can explain. */
export type ScanErrorKind = 'labelMismatch' | 'modelLoad' | 'image' | 'unknown'

export const SCAN_ERROR_KINDS: readonly ScanErrorKind[] = ['labelMismatch', 'modelLoad', 'image', 'unknown']

/**
 * Map any thrown value to an error kind, using the error's `name`
 * (LabelMismatchError, ModelLoadError, ImageLoadError). Never throws.
 * Matching by name keeps the core free of imports from the adapters.
 */
export function classifyScanError(error: unknown): ScanErrorKind {
  let name: unknown
  try {
    name = typeof error === 'object' && error !== null ? (error as { name?: unknown }).name : undefined
  } catch {
    return 'unknown'
  }
  switch (name) {
    case 'LabelMismatchError':
      return 'labelMismatch'
    case 'ModelLoadError':
      return 'modelLoad'
    case 'ImageLoadError':
      return 'image'
    default:
      return 'unknown'
  }
}
