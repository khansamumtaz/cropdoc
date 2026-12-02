# Requirements Document: CropDoc

## Introduction

CropDoc is a plant-disease scanner for small farmers. The user photographs a leaf. The app names the disease and gives a simple treatment plan. This spec covers a 2-day MVP for three crops: Tomato, Potato and Pepper (15 PlantVillage classes, including one "healthy" class per crop).

All AI runs in the browser with TensorFlow.js. The model is trained separately in Google Colab and placed in `public/model/` (`model.json` plus weight files), with class names in `public/model/labels.json`. Until the model is ready, a mock predictor implements the same interface so the whole app can be built and tested.

This spec follows `.kiro/steering/product.md`. The hard rules there (browser-only, 70% confidence threshold, English and Urdu with RTL, large high-contrast buttons on low-end phones, light "friendly ghost" style) apply to every requirement below.

### Supported classes (15)

| Crop | Classes |
| --- | --- |
| Tomato (10) | Bacterial spot, Early blight, Late blight, Leaf mold, Septoria leaf spot, Spider mites (two-spotted), Target spot, Yellow leaf curl virus, Mosaic virus, Healthy |
| Potato (3) | Early blight, Late blight, Healthy |
| Pepper (2) | Bacterial spot, Healthy |

### Out of scope

- Other crops, other datasets, or model training (done separately in Colab).
- Accounts, cloud sync, any server or API, any photo upload.
- Languages other than English and Urdu.
- Disease severity estimation from the image (severity colour only reflects healthy vs disease).

## Glossary

- **Predictor**: the interface `predict(image) → { label, confidence }[]` with two implementations, `TfjsPredictor` (real model) and `MockPredictor`.
- **Confidence**: the top-1 softmax probability, a number from 0 to 1. The threshold is 0.70.
- **Label**: a class name from `labels.json`, in the form `<Crop>___<Condition>` (for example `Tomato___Late_blight`).
- **Scan**: one photo analysed once, producing either a Diagnosis or a Retake result.

## Requirements

### Requirement 1: Home screen "Scan a Leaf"

**User Story:** As a farmer, I want one obvious button to scan a leaf, so that I can start without reading instructions.

#### Acceptance Criteria

1. WHEN the app opens THEN the system SHALL show a Home screen titled "Scan a Leaf" with a large button to take a photo with the camera and a large button to upload a photo from the gallery.
2. WHEN the user taps the camera button on a device with a camera THEN the system SHALL open the device camera to capture one photo.
3. WHEN the user taps the gallery button THEN the system SHALL open the file picker limited to image files.
4. The camera button SHALL be a file input with `capture="environment"`, and camera permission and camera errors SHALL be handled by the browser or phone, with no custom camera view in the app. IF the camera is denied or unavailable THEN the browser or phone falls back to its own file picker or shows its own message, and the gallery button SHALL always stay usable. The app SHALL NOT show its own camera-denied message.
5. WHEN a photo is chosen THEN the system SHALL show the Loading screen and start the scan.
6. The Home screen SHALL show access to Scan History and the language switch.
7. Buttons SHALL be at least 56 px tall, use text contrast of at least 4.5:1, and be usable with one thumb.
8. Button backgrounds with white text SHALL use the darker green #2F7A4B. Leaf green #3E8E5A SHALL be used for badges and accents only.

### Requirement 2: Prediction pipeline

**User Story:** As a farmer, I want the app to analyse my photo on my phone, so that it works without internet and my photo never leaves my device.

#### Acceptance Criteria

1. WHEN a scan starts THEN the system SHALL resize the image to 224x224 pixels.
2. WHEN the image is resized THEN the system SHALL normalise pixel values to the range [0, 1].
3. WHEN the input tensor is ready THEN the system SHALL run the model through the Predictor interface and return the top-1 result as `{ label, confidence }`.
4. WHEN several classes tie for the highest score THEN the system SHALL pick the one with the lowest index so the result is deterministic.
5. The system SHALL dispose of intermediate tensors after each scan so memory does not grow across scans.
6. The system SHALL load the model from `public/model/model.json` and the class names from `public/model/labels.json`, with no network request to any other origin.
7. IF the model or labels fail to load, or the number of labels does not match the model output size THEN the system SHALL show an error message and SHALL NOT show a diagnosis.
   1. NOTE: the order of `labels.json` MUST exactly match the order of the model output. The label at index `i` is the class for output `i`. The Colab training step must export labels in the same class-index order used for training. The app can only check the count, not the order, so the order must be verified by hand before release.
8. The system SHALL NOT upload, store on a server, or send the photo anywhere.
9. The system SHALL load the model as a TensorFlow.js graph model (`tf.loadGraphModel`) with input `[1,224,224,3]` float32 in [0,1] and a 15-class softmax output. It SHALL compare `labels.length` with the output length of a warm-up call.
10. The system SHALL resize with a plain stretch to 224x224, with no cropping, and SHALL apply the photo's EXIF orientation so phone photos are not rotated.
11. The system SHALL build every URL for the model, labels, fonts and data from `import.meta.env.BASE_URL`, with no hard-coded leading-slash paths.

### Requirement 3: Mock predictor

**User Story:** As a developer, I want a mock predictor behind the same interface, so that I can build and test the app before the trained model exists.

#### Acceptance Criteria

1. The system SHALL define one Predictor interface used by all screens and logic.
2. The system SHALL provide a `MockPredictor` that returns deterministic results for a given input, covering high-confidence disease, high-confidence healthy, and low-confidence cases.
3. WHEN `public/model/model.json` is present and valid THEN the system SHALL use `TfjsPredictor`. WHEN it is absent THEN the system SHALL fall back to `MockPredictor` and show a small visible "Demo mode" note.
4. Switching between the two implementations SHALL require no change to UI code.

### Requirement 4: Confidence rule and Retake screen

**User Story:** As a farmer, I want the app to say when it is unsure, so that I am never given a wrong diagnosis.

#### Acceptance Criteria

1. IF the top-1 confidence is below 0.70 THEN the system SHALL show the "Retake Photo" screen and SHALL NOT show any crop name, disease name, or treatment.
2. IF the top-1 confidence is 0.70 or higher THEN the system SHALL show the Diagnosis screen.
3. The Retake screen SHALL show these tips: use good light, include one leaf only, fill the frame with the leaf.
4. The Retake screen SHALL have a large "Retake Photo" button that returns to the Home screen scan actions.
5. The threshold check SHALL be a single pure function used everywhere, with the threshold defined as one constant.
6. WHEN a scan ends in Retake THEN the system SHALL NOT add a diagnosis entry to Scan History.

### Requirement 5: Diagnosis screen

**User Story:** As a farmer, I want to see what is wrong with my plant and what to do, so that I can act today.

#### Acceptance Criteria

1. WHEN the confidence is 0.70 or higher THEN the Diagnosis screen SHALL show the crop name, disease name (or "Healthy"), and confidence as a percentage.
2. The system SHALL show a severity colour: leaf green (#3E8E5A) for healthy, warning amber (#E8A33D) for disease.
3. The system SHALL not rely on colour alone: the screen SHALL also show a text label ("Healthy" or "Disease detected") and an icon.
4. The system SHALL show a simple Treatment Plan (short numbered steps) read from `src/data/treatments.json`.
5. `treatments.json` SHALL contain English and Urdu text for every one of the 15 classes. For healthy classes it SHALL contain care tips.
   1. Treatment text SHALL stay general and cautious, limited to practices such as removing infected leaves, avoiding overhead watering, improving airflow, and rotating crops.
   2. Treatment text SHALL NOT name any specific chemical, product, or dose.
   3. Every disease entry (not healthy entries) SHALL end with a final line telling the user to ask a local agriculture officer before using any spray. This line SHALL exist in both English and Urdu.
   4. A test SHALL check that every disease entry has this final line in both languages, and that no entry contains a dose pattern (a number followed by a unit such as ml, g, kg, l, ppm, %).
6. The label lookup SHALL be a pure function that maps a label to `{ crop, condition, isHealthy }` and to its treatment entry.
7. IF a label has no matching treatment entry THEN the system SHALL show a safe fallback message and SHALL NOT crash.
8. The screen SHALL show a button to scan another leaf.
9. Clear labels SHALL come first. Leafy wording, if any, SHALL be a small second line.

### Requirement 6: Language switch with RTL

**User Story:** As an Urdu-speaking farmer, I want to use the app in Urdu, so that I understand every screen.

#### Acceptance Criteria

1. The system SHALL provide an "English / اردو" switch reachable from every screen.
2. WHEN the user selects Urdu THEN the system SHALL render all screens with `dir="rtl"` and `lang="ur"`, and mirror layout (alignment, icon order, back arrows).
3. WHEN the user selects English THEN the system SHALL render with `dir="ltr"` and `lang="en"`.
4. All UI text, crop names, disease names, tips, errors, and treatment steps SHALL exist in both languages. A missing translation key SHALL be caught by a test.
5. The system SHALL remember the chosen language in localStorage and restore it on next launch.
6. The system SHALL use a bundled Naskh font (Noto Naskh Arabic, subset to the Urdu and Arabic-script characters the app needs where possible) that renders Urdu clearly at a readable size. Nastaliq SHALL NOT be used, to keep the precache small. The font SHALL be served locally so it works offline.
7. The language SHALL change without reloading the page.

### Requirement 7: Scan History

**User Story:** As a farmer, I want to see my past scans, so that I can compare a plant over time.

#### Acceptance Criteria

1. WHEN a scan produces a Diagnosis THEN the system SHALL save an entry with a small thumbnail, label, confidence, and date/time to localStorage.
2. The history SHALL hold at most 20 entries. WHEN a 21st entry is added THEN the system SHALL remove the oldest.
3. The history SHALL be ordered newest first.
4. The thumbnail SHALL be a downscaled JPEG data URL (about 96 px) so 20 entries stay within localStorage limits.
5. The History screen SHALL show each entry's thumbnail, crop and result, and date, with dates formatted for the selected language.
6. WHEN the user taps an entry THEN the system SHALL show its Diagnosis screen from saved data.
7. The History screen SHALL offer "Clear history" with a confirmation step.
8. IF localStorage is full, unavailable, or holds corrupted data THEN the system SHALL keep working and start with an empty history, without crashing.

### Requirement 8: Mascot "Leafy"

**User Story:** As a farmer, I want a friendly character, so that the app feels welcoming and not technical.

#### Acceptance Criteria

1. The system SHALL show Leafy, a small friendly ghost with a leaf, on the Home, Loading, and result screens (Diagnosis and Retake).
2. Leafy SHALL have these moods: `happy` (Home), `thinking` (Loading), `celebrating` (Healthy result), `concerned` (Disease result), `oops` (Retake and errors).
3. Leafy SHALL be cute and never scary, including on disease and error screens.
4. Leafy SHALL be an inline SVG with no external image requests, and SHALL carry an accessible text alternative.
5. Leafy's speech line SHALL be shown as a small second line under the clear label, in both languages.
6. Mood selection SHALL be a pure function of the screen state and result.

### Requirement 9: Offline PWA

**User Story:** As a farmer with poor signal, I want the app to work offline after the first visit, so that I can scan in the field.

#### Acceptance Criteria

1. The system SHALL provide a web app manifest (name, icons, theme colour #3E8E5A, background #F4F7F5, standalone display) so it can be installed to the home screen.
2. The system SHALL register a service worker that precaches the app shell, JS/CSS, fonts, `public/model/*`, `labels.json`, and `treatments.json`.
3. WHEN the app has loaded once online THEN the system SHALL open and complete a scan with the network turned off.
4. WHEN a new version is deployed THEN the system SHALL update the cache without breaking an open session.
5. IF the model files are not yet cached and the device is offline THEN the system SHALL show a clear "Connect once to download the model" message.
6. The system SHALL run on a low-end phone: the model SHALL be small enough to load in a few seconds, and the UI SHALL stay responsive during prediction by showing the Loading screen.

### Requirement 10: Testing

**User Story:** As a developer, I want automated property-based tests for the pure logic, so that the core rules are proven across many inputs.

#### Acceptance Criteria

1. The project SHALL use vitest and fast-check as dev dependencies, with the script `"test": "vitest run"` in `package.json`. (Already installed.)
2. The system SHALL have fast-check property tests for each of the following:
   1. **Confidence threshold:** for any confidence in [0, 1], the check returns Retake if and only if confidence < 0.70, and never returns a diagnosis below 0.70.
   2. **Label lookup:** for every label in the 15-class list, lookup returns the right crop, condition, and healthy flag, and a treatment with non-empty English and Urdu text. For any unknown string, lookup returns a safe "unknown" result without throwing.
   3. **Top-1 selection:** for any non-empty array of scores, the selected index holds the maximum value, and on ties it is the lowest index.
   4. **History:** for any sequence of added entries, the history length is at most 20, entries are newest first, and the kept entries are the most recent ones in order.
   5. **Image normalisation:** for any pixel values in 0 to 255, every normalised value is within [0, 1], and the output length is 224 x 224 x 3.
3. Pure logic SHALL live in small functions with no DOM, React, or TensorFlow.js dependency, so the tests run fast in Node.
4. Tests SHALL also check that every translation key exists in both English and Urdu.
5. `npm test` SHALL pass before the MVP is considered done.

### Requirement 11: Scope and delivery

**User Story:** As the project owner, I want a small scope, so that the MVP is finished in 2 days.

#### Acceptance Criteria

1. The MVP SHALL include only Requirements 1 to 10 and SHALL cover only Tomato, Potato and Pepper.
   1. Work SHALL be built and delivered in this priority order:
      1. **Priority 1:** Requirements 1 to 5 (home, prediction, confidence rule, retake, diagnosis), with the tests from Requirement 10 for that logic.
      2. **Priority 2:** Requirements 6 and 7 (language and RTL, scan history).
      3. **Priority 3:** Requirements 8 and 9 (Leafy moods, PWA offline).
   2. The following are lowest priority and SHALL be cuttable without breaking the app:
      1. PWA offline caching (Requirement 9, service worker and precache). The app SHALL work online without it.
      2. Leafy mood polish (Requirement 8). A single default Leafy SHALL be enough as a fallback. Extra moods are polish.
   3. WHEN the owner trained model is ready, the final task SHALL verify that the deployed build uses the real `TfjsPredictor` and shows no "Demo mode" note.
2. Written text SHALL be kept short and simple, suitable for a reader with low literacy.
3. The code SHALL be TypeScript. The app SHALL need no server, no API keys, and no environment secrets.
4. Swapping in the trained model SHALL need only copying files into `public/model/`, with no code changes.
