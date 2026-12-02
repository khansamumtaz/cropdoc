/**
 * The 15 PlantVillage class labels, exactly as the Colab notebook writes them to labels.json.
 * Note the comma in "Pepper,_bell" and the space in the spider mites label.
 * These strings are the keys in treatments.json, the i18n tables and the test fixtures.
 */
export const CLASS_LABELS = [
  'Pepper,_bell___Bacterial_spot',
  'Pepper,_bell___healthy',
  'Potato___Early_blight',
  'Potato___healthy',
  'Potato___Late_blight',
  'Tomato___Bacterial_spot',
  'Tomato___Early_blight',
  'Tomato___healthy',
  'Tomato___Late_blight',
  'Tomato___Leaf_Mold',
  'Tomato___Septoria_leaf_spot',
  'Tomato___Spider_mites Two-spotted_spider_mite',
  'Tomato___Target_Spot',
  'Tomato___Tomato_mosaic_virus',
  'Tomato___Tomato_Yellow_Leaf_Curl_Virus',
] as const

export type ClassLabel = (typeof CLASS_LABELS)[number]
