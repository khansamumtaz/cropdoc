import type { ClassLabel } from '../data/classes'

export interface LabelNames {
  /** Crop name shown to the user, for example "Pepper" for the label key "Pepper,_bell". */
  crop: string
  /** Disease name, or "Healthy". */
  disease: string
}

/**
 * English display names. The 15 real label strings are the keys, and the type makes a missing label a compile error.
 * The Urdu table (labelNames.ur.ts) has the same keys.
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
