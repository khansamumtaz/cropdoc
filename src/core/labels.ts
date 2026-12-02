import type { ParsedLabel, TreatmentEntry } from './types'

const SEPARATOR = '___'

/**
 * Split a PlantVillage label on the FIRST "___" only.
 * "Pepper,_bell___Bacterial_spot" gives crop "Pepper,_bell" and condition "Bacterial_spot".
 * Returns null for anything that has no separator or an empty side. Never throws.
 * Display names for crops and diseases come from the i18n tables, not from here.
 */
export function parseLabel(label: string): ParsedLabel | null {
  if (typeof label !== 'string') return null
  const at = label.indexOf(SEPARATOR)
  if (at <= 0) return null
  const crop = label.slice(0, at)
  const condition = label.slice(at + SEPARATOR.length)
  if (condition === '') return null
  return { crop, condition, isHealthy: condition.toLowerCase() === 'healthy' }
}

/** The treatment entry for a label, or null when there is none. Never throws. */
export function lookupTreatment(
  label: string,
  treatments: Readonly<Record<string, TreatmentEntry>>,
): TreatmentEntry | null {
  if (typeof label !== 'string') return null
  return Object.hasOwn(treatments, label) ? treatments[label] : null
}

/**
 * Validate the parsed content of labels.json: a non-empty list of non-empty strings.
 * Returns a copy of the list, or null if the shape is wrong. Never throws.
 * The order must be kept as is: label i is the class for model output i.
 */
export function parseLabelsJson(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null
  if (!raw.every((item) => typeof item === 'string' && item !== '')) return null
  return [...(raw as string[])]
}

/** Thrown when labels.json does not have one entry per model output. */
export class LabelMismatchError extends Error {
  readonly labelsLength: number
  readonly outputLength: number

  constructor(labelsLength: number, outputLength: number) {
    super(`labels.json has ${labelsLength} entries but the model output has ${outputLength}`)
    this.name = 'LabelMismatchError'
    this.labelsLength = labelsLength
    this.outputLength = outputLength
  }
}

/** Throws LabelMismatchError if and only if the two lengths differ. Works for any model type. */
export function assertLabelCount(labelsLength: number, outputLength: number): void {
  if (labelsLength !== outputLength) {
    throw new LabelMismatchError(labelsLength, outputLength)
  }
}
