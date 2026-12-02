import { parseLabel } from '../core/labels'
import type { ClassLabel } from '../data/classes'

export interface LabelNames {
  /** Crop name shown to the user, for example "Pepper" for the label key "Pepper,_bell". */
  crop: string
  /** Disease name, or "Healthy". */
  disease: string
}

/**
 * English display names for the 15 class labels. The label strings are the keys.
 * The Urdu names and the language switch come with the i18n tables (task 19).
 */
export const LABEL_NAMES_EN: Record<ClassLabel, LabelNames> = {
  'Pepper,_bell___Bacterial_spot': { crop: 'Pepper', disease: 'Bacterial spot' },
  'Pepper,_bell___healthy': { crop: 'Pepper', disease: 'Healthy' },
  'Potato___Early_blight': { crop: 'Potato', disease: 'Early blight' },
  'Potato___healthy': { crop: 'Potato', disease: 'Healthy' },
  'Potato___Late_blight': { crop: 'Potato', disease: 'Late blight' },
  'Tomato___Bacterial_spot': { crop: 'Tomato', disease: 'Bacterial spot' },
  'Tomato___Early_blight': { crop: 'Tomato', disease: 'Early blight' },
  'Tomato___healthy': { crop: 'Tomato', disease: 'Healthy' },
  'Tomato___Late_blight': { crop: 'Tomato', disease: 'Late blight' },
  'Tomato___Leaf_Mold': { crop: 'Tomato', disease: 'Leaf mold' },
  'Tomato___Septoria_leaf_spot': { crop: 'Tomato', disease: 'Septoria leaf spot' },
  'Tomato___Spider_mites Two-spotted_spider_mite': { crop: 'Tomato', disease: 'Spider mites (two-spotted)' },
  'Tomato___Target_Spot': { crop: 'Tomato', disease: 'Target spot' },
  'Tomato___Tomato_mosaic_virus': { crop: 'Tomato', disease: 'Mosaic virus' },
  'Tomato___Tomato_Yellow_Leaf_Curl_Virus': { crop: 'Tomato', disease: 'Yellow leaf curl virus' },
}

function tidy(text: string): string {
  return text.replace(/[_,]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/**
 * Display names for any label. Known labels use the table above. An unknown label
 * (for example from a different model) gets readable names built from the label text.
 * Never throws and never returns an empty crop name.
 */
export function displayNamesEn(label: string): LabelNames {
  if (Object.hasOwn(LABEL_NAMES_EN, label)) return LABEL_NAMES_EN[label as ClassLabel]
  const parsed = parseLabel(label)
  if (parsed === null) return { crop: 'Unknown plant', disease: tidy(String(label)) || 'Unknown' }
  return {
    crop: tidy(parsed.crop) || 'Unknown plant',
    disease: parsed.isHealthy ? 'Healthy' : tidy(parsed.condition) || 'Unknown',
  }
}
