import type { ClassLabel } from '../data/classes'
import type { LabelNames } from './labelNames.en'

/**
 * Urdu display names, keyed by the same 15 real label strings as the English table.
 * "Pepper,_bell" is shown as "شملہ مرچ". Common English disease names are kept in brackets
 * because farmers often know them. A native Urdu speaker should review these before release.
 */
export const LABEL_NAMES_UR: Record<ClassLabel, LabelNames> = {
  'Pepper,_bell___Bacterial_spot': { crop: 'شملہ مرچ', disease: 'بیکٹیریائی دھبے' },
  'Pepper,_bell___healthy': { crop: 'شملہ مرچ', disease: 'صحت مند' },
  'Potato___Early_blight': { crop: 'آلو', disease: 'اگیتا جھلساؤ (ارلی بلائٹ)' },
  'Potato___healthy': { crop: 'آلو', disease: 'صحت مند' },
  'Potato___Late_blight': { crop: 'آلو', disease: 'پچھیتا جھلساؤ (لیٹ بلائٹ)' },
  'Tomato___Bacterial_spot': { crop: 'ٹماٹر', disease: 'بیکٹیریائی دھبے' },
  'Tomato___Early_blight': { crop: 'ٹماٹر', disease: 'اگیتا جھلساؤ (ارلی بلائٹ)' },
  'Tomato___healthy': { crop: 'ٹماٹر', disease: 'صحت مند' },
  'Tomato___Late_blight': { crop: 'ٹماٹر', disease: 'پچھیتا جھلساؤ (لیٹ بلائٹ)' },
  'Tomato___Leaf_Mold': { crop: 'ٹماٹر', disease: 'پتوں کی پھپھوندی (لیف مولڈ)' },
  'Tomato___Septoria_leaf_spot': { crop: 'ٹماٹر', disease: 'سپٹوریا پتوں کے دھبے' },
  'Tomato___Spider_mites Two-spotted_spider_mite': { crop: 'ٹماٹر', disease: 'مکڑی کے کیڑے (دو دھبوں والے)' },
  'Tomato___Target_Spot': { crop: 'ٹماٹر', disease: 'نشانہ نما دھبے (ٹارگٹ اسپاٹ)' },
  'Tomato___Tomato_mosaic_virus': { crop: 'ٹماٹر', disease: 'موزیک وائرس' },
  'Tomato___Tomato_Yellow_Leaf_Curl_Virus': { crop: 'ٹماٹر', disease: 'پیلے پتوں کے مڑنے کا وائرس' },
}
