/**
 * English UI text. This object defines the keys: `Strings` below is built from it,
 * and the Urdu table must have exactly the same keys, so a missing translation is a compile error.
 * Treatment steps live in src/data/treatments.json. Crop and disease names live in labelNames.*.ts.
 */
export const en = {
  // Shared
  back: 'Back',
  healthy: 'Healthy',
  unknownPlant: 'Unknown plant',
  unknown: 'Unknown',
  languageLabel: 'Language',
  demoModeTitle: 'Demo mode',
  demoModeText: 'Results are samples, not a real diagnosis.',

  // Home
  homeTitle: 'Scan a Leaf',
  homeLead: 'Take a photo of one leaf, or choose a photo from your gallery.',
  takePhoto: 'Take a Photo',
  uploadGallery: 'Upload from Gallery',
  historyLink: 'Scan History',

  // Loading
  loadingTitle: 'Checking your leaf',
  loadingLead: 'Please wait. This can take a few seconds on an older phone.',

  // Retake
  retakeTitle: 'Retake Photo',
  retakeLead: 'We are not sure about this leaf. Please take a new photo.',
  retakeTipsTitle: 'Tips for a good photo',
  tipLight: 'Use good light.',
  tipOneLeaf: 'Show one leaf only.',
  tipFillFrame: 'Fill the frame with the leaf.',
  retakeButton: 'Retake Photo',

  // Diagnosis
  diagnosisTitle: 'Diagnosis',
  factCrop: 'Crop',
  factResult: 'Result',
  factConfidence: 'Confidence',
  factDate: 'Scanned',
  severityDisease: 'Disease detected',
  treatmentPlan: 'Treatment Plan',
  careTips: 'Care Tips',
  noTreatment: 'No advice is available for this result yet. Please ask a local agriculture officer.',
  scanAnother: 'Scan another leaf',

  // Errors
  errModelLoadTitle: 'Scanner not ready',
  errModelLoadMessage: 'The leaf scanner could not start. Check your internet connection and try again.',
  errLabelTitle: 'Setup problem',
  errLabelMessage: 'The model and its list of plant names do not match, so no result can be shown. Please tell the app owner.',
  errImageTitle: 'Photo problem',
  errImageMessage: 'We could not read this photo. Please try a different photo.',
  errUnknownTitle: 'Something went wrong',
  errUnknownMessage: 'Something went wrong. Please try again.',

  // The Haunted Field: small ghost lines under the clear labels
  ghostCurseFound: 'Curse detected',
  ghostNoCurse: 'No curse found',
  ghostLiftCurse: 'How to lift the curse',
  ghostMistThick: 'The mist is too thick',
  ghostPastHauntings: 'Past hauntings',

  // Execution verdict: an incurable disease (Doctor Blight)
  executionTitle: 'Incurable: remove the plant',
  executionGhost: "The doctor's sentence: execution",
  executionSealText: 'INCURABLE',
  quarantineTitle: 'Quarantine Orders',
  quarantineUproot: 'Uproot the whole plant, roots included.',
  quarantineBag: 'Put it in a bag, tie it shut and destroy it far from the field. Do not compost it.',
  quarantineWash: 'Wash your hands and your tools with soap and water.',
  quarantineCheck: 'Check the plants nearby for the same signs.',
  confirmBeforeRemoving: 'This disease can be incurable. Please confirm with a local agriculture officer before you remove the plant.',

  // Leafy, the ghost mascot: accessible text for each mood
  leafyHappy: 'Leafy, a friendly ghost with a leaf on her head, smiling',
  leafyThinking: 'Leafy the ghost holding a lantern and thinking',
  leafyCelebrating: 'Leafy the ghost cheering with her arms up',
  leafyConcerned: 'Leafy the ghost looking a little worried',
  leafyOops: 'Leafy the ghost saying oops',
  loadingPreviewAlt: 'Your photo, being checked',

  // Scan history
  historyTitle: 'Scan History',
  historyLead: 'Your last 20 scans, newest first.',
  historyEmpty: 'No scans saved yet. Scan a leaf and it will show up here.',
  historyThumbAlt: 'Photo of the scanned leaf',
  historyClear: 'Clear history',
  historyClearAsk: 'Delete all saved scans?',
  historyClearYes: 'Yes, delete',
  historyClearNo: 'No, keep them',
}

/** The shared key type. Every language table must have all of these keys. */
export type Strings = { [Key in keyof typeof en]: string }
