import { parseLabel } from '../core/labels'
import type { Lang } from '../core/lang'
import type { ClassLabel } from '../data/classes'
import { LABEL_NAMES_EN, type LabelNames } from './labelNames.en'
import { LABEL_NAMES_UR } from './labelNames.ur'
import { STRINGS } from './strings'

export type { LabelNames }

export const LABEL_NAMES: Readonly<Record<Lang, Readonly<Record<ClassLabel, LabelNames>>>> = {
  en: LABEL_NAMES_EN,
  ur: LABEL_NAMES_UR,
}

function tidy(text: string): string {
  return text.replace(/[_,]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * Crop and disease names for any label, in the chosen language.
 * Known labels come from the tables. An unknown label (for example from a different model)
 * gets readable names built from the label text. Never throws and never returns an empty crop name.
 */
export function displayNames(label: string, lang: Lang): LabelNames {
  const table = LABEL_NAMES[lang]
  if (Object.hasOwn(table, label)) return table[label as ClassLabel]
  const t = STRINGS[lang]
  const parsed = parseLabel(label)
  if (parsed === null) return { crop: t.unknownPlant, disease: tidy(String(label)) || t.unknown }
  return {
    crop: tidy(parsed.crop) || t.unknownPlant,
    disease: parsed.isHealthy ? t.healthy : tidy(parsed.condition) || t.unknown,
  }
}
