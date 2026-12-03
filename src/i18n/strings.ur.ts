import type { Strings } from './strings.en'

/**
 * Urdu UI text. Typed as `Strings`, so a missing or extra key is a compile error.
 * Written by an AI assistant: a native Urdu speaker should review it before release.
 */
export const ur: Strings = {
  // Shared
  back: 'واپس',
  healthy: 'صحت مند',
  unknownPlant: 'نامعلوم پودا',
  unknown: 'نامعلوم',
  languageLabel: 'زبان',
  demoModeTitle: 'ڈیمو موڈ',
  demoModeText: 'یہ نتائج نمونے ہیں، اصل تشخیص نہیں۔',

  // Home
  homeTitle: 'پتے کو اسکین کریں',
  homeLead: 'ایک پتے کی تصویر لیں، یا گیلری سے تصویر چنیں۔',
  takePhoto: 'تصویر لیں',
  uploadGallery: 'گیلری سے تصویر چنیں',
  historyLink: 'اسکین کی تاریخ',

  // Loading
  loadingTitle: 'آپ کے پتے کی جانچ ہو رہی ہے',
  loadingLead: 'براہ کرم انتظار کریں۔ پرانے فون پر چند سیکنڈ لگ سکتے ہیں۔',

  // Retake
  retakeTitle: 'دوبارہ تصویر لیں',
  retakeLead: 'ہمیں اس پتے کے بارے میں یقین نہیں ہے۔ براہ کرم نئی تصویر لیں۔',
  retakeTipsTitle: 'اچھی تصویر کے لیے مشورے',
  tipLight: 'اچھی روشنی استعمال کریں۔',
  tipOneLeaf: 'صرف ایک پتا دکھائیں۔',
  tipFillFrame: 'پتے کو پوری تصویر میں بھر دیں۔',
  retakeButton: 'دوبارہ تصویر لیں',

  // Diagnosis
  diagnosisTitle: 'تشخیص',
  factCrop: 'فصل',
  factResult: 'نتیجہ',
  factConfidence: 'یقین کی شرح',
  factDate: 'اسکین کا وقت',
  severityDisease: 'بیماری کا پتا چلا',
  treatmentPlan: 'علاج کا منصوبہ',
  careTips: 'دیکھ بھال کے مشورے',
  noTreatment: 'اس نتیجے کے لیے ابھی کوئی مشورہ دستیاب نہیں۔ براہ کرم اپنے مقامی زرعی افسر سے پوچھیں۔',
  scanAnother: 'دوسرا پتا اسکین کریں',

  // Errors
  errModelLoadTitle: 'اسکینر تیار نہیں',
  errModelLoadMessage: 'پتوں کا اسکینر شروع نہیں ہو سکا۔ اپنا انٹرنیٹ دیکھیں اور دوبارہ کوشش کریں۔',
  errLabelTitle: 'سیٹ اپ میں مسئلہ',
  errLabelMessage: 'ماڈل اور پودوں کے ناموں کی فہرست آپس میں میل نہیں کھاتیں، اس لیے کوئی نتیجہ نہیں دکھایا جا سکتا۔ براہ کرم ایپ کے مالک کو بتائیں۔',
  errImageTitle: 'تصویر میں مسئلہ',
  errImageMessage: 'ہم یہ تصویر نہیں پڑھ سکے۔ براہ کرم کوئی دوسری تصویر آزمائیں۔',
  errUnknownTitle: 'کچھ غلط ہو گیا',
  errUnknownMessage: 'کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔',

  // The Haunted Field: small ghost lines under the clear labels
  ghostCurseFound: 'آسیب کا پتا چلا',
  ghostNoCurse: 'کوئی آسیب نہیں ملا',
  ghostLiftCurse: 'آسیب اتارنے کا طریقہ',
  ghostMistThick: 'دھند بہت گہری ہے',
  ghostPastHauntings: 'پرانے آسیب',

  // Execution verdict: an incurable disease (Doctor Blight)
  executionTitle: 'ناقابل علاج: پودا ہٹا دیں',
  executionGhost: 'ڈاکٹر کا فیصلہ: خاتمہ',
  executionSealText: 'ناقابل علاج',
  quarantineTitle: 'قرنطینہ کی ہدایات',
  quarantineUproot: 'پورا پودا جڑوں سمیت اکھاڑ دیں۔',
  quarantineBag: 'اسے تھیلے میں ڈال کر منہ باندھ دیں اور کھیت سے دور تلف کر دیں۔ اس کی کھاد نہ بنائیں۔',
  quarantineWash: 'اپنے ہاتھ اور اوزار صابن اور پانی سے دھوئیں۔',
  quarantineCheck: 'آس پاس کے پودوں میں اسی طرح کی علامات دیکھیں۔',
  confirmBeforeRemoving: 'یہ بیماری ناقابل علاج ہو سکتی ہے۔ پودا ہٹانے سے پہلے اپنے مقامی زرعی افسر سے تصدیق کر لیں۔',

  // Leafy, the ghost mascot: accessible text for each mood
  leafyHappy: 'لیفی، سر پر پتے والا دوستانہ بھوت، مسکراتے ہوئے',
  leafyThinking: 'لیفی بھوت، لالٹین اٹھائے سوچ رہی ہے',
  leafyCelebrating: 'لیفی بھوت، بازو اٹھا کر خوشی منا رہی ہے',
  leafyConcerned: 'لیفی بھوت، تھوڑی پریشان نظر آ رہی ہے',
  leafyOops: 'لیفی بھوت، اوہو کہہ رہی ہے',
  loadingPreviewAlt: 'آپ کی تصویر، جس کی جانچ ہو رہی ہے',

  // Scan history
  historyTitle: 'اسکین کی تاریخ',
  historyLead: 'آپ کے آخری 20 اسکین، نئے سب سے اوپر۔',
  historyEmpty: 'ابھی کوئی اسکین محفوظ نہیں۔ کسی پتے کو اسکین کریں تو وہ یہاں نظر آئے گا۔',
  historyThumbAlt: 'اسکین کیے گئے پتے کی تصویر',
  historyClear: 'تاریخ مٹائیں',
  historyClearAsk: 'کیا تمام محفوظ اسکین مٹا دیں؟',
  historyClearYes: 'ہاں، مٹا دیں',
  historyClearNo: 'نہیں، رہنے دیں',
}
