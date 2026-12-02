import type { TreatmentEntry } from '../core/types'
import raw from './treatments.json'

/** The treatment table, typed. Keys are the 15 class labels. Safety rules are tested in treatments.test.ts. */
export const treatments: Readonly<Record<string, TreatmentEntry>> = raw
