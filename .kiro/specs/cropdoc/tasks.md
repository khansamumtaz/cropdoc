# Implementation Plan: CropDoc

Tasks are ordered by priority tier. Each task is small and can run on its own. A property test sits in the same task as the logic it checks. Run `npm test` after each task.

Rules that apply to every task:
- Every URL for the model, labels, fonts and data is built from `import.meta.env.BASE_URL` (through the `assetUrl()` helper in task 6). No hard-coded leading-slash paths.
- Model facts: graph model loaded with `tf.loadGraphModel`, input `[1,224,224,3]` float32 in [0,1] (divide by 255 only), 15-class softmax output.
- Primary buttons use `#2F7A4B` with white text. `#3E8E5A` is for badges and accents only.

Tier 3 (tasks 25 to 29) is cuttable. Tiers 1 and 2 must work without it.

## Tier 1: Scan, confidence rule, diagnosis (Requirements 1 to 5)

- [ ] 1. Project skeleton
  - Create folders `src/core`, `src/adapters`, `src/data`, `src/i18n`, `src/ui/screens`, `src/ui/components`.
  - Add `src/core/types.ts` with `Prediction`, `Predictor`, `Decision`, `ParsedLabel`, `HistoryEntry`.
  - Add the vitest config (node environment). `fast-check`, `vitest` and the `test` script are already installed.
  - _Requirements: 10.1, 10.3_

- [ ] 2. Agent hook: run tests on save
  - Create the hook with the `createHook` tool (not by hand-writing the file): trigger `PostFileSave`, matcher `(^|[\\/])src[\\/]core[\\/]|treatments\.json$`, action type `agent` with a prompt telling the agent to run `npm test` and report failures (an `agent` action is used so the result is reported back; a `command` action is the alternative if the user prefers a silent run).
  - Check that saving a file in `src/core/` triggers it and that saving `src/data/treatments.json` triggers it. Check that saving `src/App.tsx` does not.
  - _Requirements: 10.5_

- [ ] 3. Keep `.kiro/specs` and `.kiro/steering` committed
  - Confirm `.gitignore` has no rule that matches `.kiro`, `.kiro/specs` or `.kiro/steering` (it has none today). Run `git check-ignore -v .kiro/steering/product.md .kiro/specs/cropdoc/tasks.md`. It must print nothing.
  - Find the real git root first (`git rev-parse --show-toplevel`). The workspace also holds a nested `cropdoc/.git`. If the root is not the project folder, tell the user before committing anything.
  - Stage and commit `.kiro/steering/` and `.kiro/specs/` by name (no `git add .`).
  - Add a one-line note to `README.md`: ".kiro/specs and .kiro/steering must stay committed and never ignored."
  - _Requirements: 11.3_

- [x] 4. Confidence rule with property test
  - [x] 4.1 Write `src/core/confidence.ts`: `CONFIDENCE_THRESHOLD = 0.7` and `decide(p)`. The `retake` variant carries only `confidence`, no label.
  - [x] 4.2 Write `src/core/confidence.test.ts` (fast-check): for any `c` in [0,1], `decide` returns `retake` iff `c < 0.7`; a `retake` result has no `label` field; exactly 0.7 is a diagnosis.
  - _Requirements: 4.1, 4.2, 4.5, 10.2.1_

- [x] 5. Top-1 selection with property test
  - [x] 5.1 Write `src/core/topk.ts`: `argmaxTop1(scores)` with lowest index on ties, throws on empty, treats NaN as lowest.
  - [x] 5.2 Write `src/core/topk.test.ts`: the chosen value is the max; no lower index holds the same max; the result is deterministic.
  - _Requirements: 2.3, 2.4, 10.2.3_

- [x] 6. Asset URL helper with property test
  - [x] 6.1 Write `src/core/assetUrl.ts`: `joinBase(base, path)` (pure) and `assetUrl(path)` which calls `joinBase(import.meta.env.BASE_URL, path)`. `joinBase` always produces exactly one `/` between base and path and never doubles slashes.
  - [x] 6.2 Write `src/core/assetUrl.test.ts`: for any base that ends with `/` and any relative path without a leading `/`, the result is `base + path`; the result never contains `//` after the first character (except in a `http://` style base); a path given with a leading `/` is treated like one without.
  - [x] 6.3 Add an ESLint rule or a test that greps `src/` for string literals like `'/model/`, `'/fonts/` and `'/data/` and fails if it finds any.
  - _Requirements: 2.11_

- [x] 7. Image normalisation with property test
  - [x] 7.1 Write `src/core/normalise.ts`: `normalisePixels(rgba)` drops alpha and divides each channel by 255. Nothing else (no mean or std, no [-1,1] scaling).
  - [x] 7.2 Write `src/core/normalise.test.ts`: every output is in [0,1]; output length is `pixels * 3`; a 224x224 RGBA input gives 150528 values; 0 maps to 0 and 255 maps to 1.
  - _Requirements: 2.1, 2.2, 10.2.5_

- [x] 8. Label parsing and lookup with property test
  - [x] 8.1 Add `src/data/classes.ts` with the 15 PlantVillage labels in the form `Crop___Condition` (Tomato 10, Potato 3, Pepper 2), using the exact PlantVillage names (for example `Pepper,_bell___Bacterial_spot`, `Tomato___Tomato_Yellow_Leaf_Curl_Virus`). Confirm them against the real `labels.json` when it arrives.
  - [x] 8.2 Write `src/core/labels.ts`: `parseLabel(label)` returns `{ crop, condition, isHealthy }` or `null`; `lookupTreatment(label, treatments)` returns the entry or `null`. Neither throws.
  - [x] 8.3 Write `src/core/labels.test.ts`: all 15 labels parse with the right crop and healthy flag (exactly 3 healthy); any random string does not throw; unknown labels return `null`.
  - _Requirements: 5.6, 5.7, 10.2.2_

- [x] 9. Label-count check with property test
  - [x] 9.1 Write `assertLabelCount(labelsLength, outputLength)` in `src/core/labels.ts`. It throws `LabelMismatchError` iff the two numbers differ. It takes plain numbers, so it works for any model type.
  - [x] 9.2 Add a property test in `labels.test.ts`: for any two non-negative integers, it throws iff they differ; it never throws when they are equal.
  - _Requirements: 2.7, 2.9, 10.2.2_

- [x] 10. Treatments data (English and Urdu) with safety tests
  - [x] 10.1 Write `src/data/treatments.json` for all 15 classes, each with `en` and `ur`, shaped `{ steps: string[], officer?: string }`.
    - Text stays general: remove infected leaves, avoid overhead watering, improve airflow, rotate crops.
    - No chemical names, no products, no doses.
    - Every disease entry has the `officer` line ("Ask a local agriculture officer before using any spray.") in both languages. Healthy entries have care tips and no `officer`.
  - [x] 10.2 Write `src/data/treatments.test.ts`: all 15 labels present; non-empty `en` and `ur` steps; every disease entry has a non-empty `officer` in both languages; no text matches a dose pattern (`\d\s*(ml|g|kg|l|ppm|%)`) or a short chemical blocklist; for any label from `classes.ts`, lookup is non-null.
  - [x] 10.3 Mark the Urdu text for review by a native speaker in `README.md`.
  - _Requirements: 5.4, 5.5, 5.5.1 to 5.5.4, 10.2.2_

- [x] 11. Predictor interface and mock predictor
  - [x] 11.1 Write `src/adapters/predictor.ts` with the `Predictor` interface (`kind`, `load()`, `predict(pixels)`).
  - [x] 11.2 Write `src/adapters/mockPredictor.ts`: deterministic for a given input; three scenarios: disease 0.92, healthy 0.88, low confidence 0.41; `setScenario()` for tests.
  - [x] 11.3 Write `src/adapters/mockPredictor.test.ts`: the same input gives the same output; every returned label is in the 15-class list; confidence is in [0,1].
  - _Requirements: 3.1, 3.2, 3.4_

- [x] 12. Real TFJS graph-model predictor
  - [x] 12.1 Write `src/adapters/tfjsPredictor.ts`: `tf.loadGraphModel(assetUrl('model/model.json'))` and `fetch(assetUrl('model/labels.json'))`.
  - [x] 12.2 In `load()`, run one warm-up call on a zeros tensor `[1,224,224,3]`, read the output length, and call `assertLabelCount(labels.length, outputLength)`. Dispose the warm-up tensors.
  - [x] 12.3 `predict()` builds a `[1,224,224,3]` float32 tensor inside `tf.tidy`, runs the model, reads the softmax scores, calls `argmaxTop1`, and returns `{ label, confidence }`. No leaked tensors (check `tf.memory().numTensors` before and after in a manual check).
  - [x] 12.4 Fall back to the `cpu` backend if WebGL fails.
  - [x] 12.5 Add `public/model/README.md`: graph model from a SavedModel, input `[1,224,224,3]` float32 in [0,1] (divide by 255 only, no rescaling layer), softmax over 15 classes, `labels.json` generated by the Colab notebook from the training class list in model output order.
  - _Requirements: 2.3, 2.5, 2.6, 2.7, 2.9_

- [x] 13. Predictor selection (mock only when `model.json` is missing)
  - [x] 13.1 Write the pure function `classifyModelResponse({ status, contentType, body })` in `src/core/modelCheck.ts`. It returns `present` (2xx, JSON content type, body parses as a JSON object), `missing` (404, 410, or a 2xx answer that is not JSON) or `error` (any other failing status, or a JSON content type with a broken body). (Vite dev returns `index.html` with status 200 for missing files, so the content check is needed.)
  - [x] 13.2 Write `src/core/modelCheck.test.ts`: 200 with HTML is false; 404 is false; 200 with JSON is true; for any non-JSON string body the result is false and nothing throws.
  - [x] 13.3 Write `createPredictor()` in `src/adapters/createPredictor.ts`: fetch `assetUrl('model/model.json')`; return `TfjsPredictor` for `present`, `MockPredictor` for `missing`, and throw `ModelLoadError` for `error` or a network failure.
  - [x] 13.4 A load error from a present model must not fall back to the mock. It goes to the Error screen.
  - _Requirements: 3.3, 2.7_

- [ ] 14. Image loader adapter
  - [x] 14.1 Write `src/adapters/imageLoader.ts`: `createImageBitmap(file, { imageOrientation: 'from-image' })`, then draw on a canvas with `drawImage(bitmap, 0, 0, 224, 224)`. That is a plain stretch: no cropping and no padding. Then `getImageData` and `normalisePixels`.
  - [x] 14.2 Add a 96 px JPEG thumbnail function (quality 0.6) returning a data URL. The thumbnail also uses `from-image` orientation.
  - [x] 14.3 Close the bitmap after use. Throw a typed error for unreadable or non-image files.
  - [ ] 14.4 Manual check on a real phone: a portrait photo is not rotated or cropped.
  - _Requirements: 2.1, 2.2, 2.10, 7.4_

- [x] 15. Basic styling and shared components
  - [x] 15.1 Add CSS variables with the steering palette in `src/index.css`: `--green #3E8E5A` (badges, accents), `--green-button #2F7A4B` (button backgrounds with white text, contrast about 5.2:1), plus the rest of the palette. Light theme, logical properties only (no `left` or `right`).
  - [x] 15.2 Build `BigButton` (min height 56 px, 18 px or larger text, white on `--green-button`), `SeverityBadge` (green `#3E8E5A` or amber `#E8A33D`, with text and icon), `TreatmentList` (numbered steps, officer line last).
  - [x] 15.3 Remove the Vite template content from `App.tsx` and `App.css`.
  - _Requirements: 1.7, 1.8, 5.2, 5.3_

- [x] 16. Home, Loading, Retake and Diagnosis screens (English only for now)
  - [x] 16.1 Home: title "Scan a Leaf", camera button (`<input type="file" accept="image/*" capture="environment">`), gallery button, "Demo mode" note when `kind === 'mock'`, the gallery button always works. (A `capture` file input hands camera permission to the browser or phone, which falls back to the file picker, so the app cannot show its own camera-denied message.)
  - [x] 16.2 Loading: text status, yields a frame before heavy work so it paints.
  - [x] 16.3 Retake: three tips (good light, one leaf, fill the frame), large "Retake Photo" button. Shows no crop, disease or treatment.
  - [x] 16.4 Diagnosis: crop, disease or "Healthy", confidence %, severity badge, treatment plan, "Scan another leaf" button, fallback message when there is no treatment entry.
  - [x] 16.5 Error screen: model load failed, label count mismatch, unreadable image, with a way back to Home.
  - _Requirements: 1.1 to 1.5, 4.1 to 4.4, 5.1 to 5.9_

- [ ] 17. Wire the scan flow
  - [x] 17.1 Write the `useScan` hook and the screen state machine in `App.tsx` (Home, Loading, Diagnosis, Retake, Error). Flow: file, image loader, normalise, predictor, `decide`, screen.
  - [x] 17.2 Only a `diagnosis` decision reaches the Diagnosis screen. A `retake` decision goes to Retake and nothing is saved.
  - [ ] 17.3 Manual check with the mock in all three scenarios.
  - _Requirements: 1.5, 2.8, 4.1, 4.2, 4.6_

- [ ] 18. Checkpoint: Tier 1 done
  - Run `npm test`, `npm run lint` and `npm run build`. Fix any failure. Ask the user if questions come up.
  - Status: tests, `tsc -b`, lint and build pass. Still open: the manual browser check in 17.3 (and 14.4 on a real phone).

## Tier 2: Language and history (Requirements 6 and 7)

- [x] 19. i18n strings with parity test
  - [x] 19.1 Write `src/i18n/strings.en.ts` and `strings.ur.ts` with one shared key type, so a missing key is a compile error. Include screen text, tips, errors, crop names, disease names, Leafy lines.
  - [x] 19.2 Write `src/i18n/strings.test.ts`: key sets are equal; all values are non-empty; every one of the 15 labels has a display name in both languages.
  - _Requirements: 6.4, 10.4_

- [ ] 20. Language provider, RTL and Naskh font (20.6, the manual check, is still open)
  - [x] 20.1 Write the pure helper `parseLang(raw)` returning `'en'` or `'ur'` (default `'en'`) and a fast-check test: any string gives a valid language and never throws.
  - [x] 20.2 Write `I18nProvider` and a `useI18n` hook. On change it sets `document.documentElement.lang` and `dir` and saves to `localStorage` (`cropdoc.lang`). No page reload.
  - [x] 20.3 Add `LanguageSwitch` ("English / اردو") on every screen.
  - [x] 20.4 Add the Noto Naskh Arabic woff2 subset in `public/fonts/` and an `@font-face` rule whose URL is built from `BASE_URL`, used for Urdu only. No Nastaliq.
  - [x] 20.5 Replace hard-coded English in all screens with `t(key)`. Flip directional icons under `[dir=rtl]`. Format dates with `Intl.DateTimeFormat` (`ur-PK` or `en-GB`).
  - [ ] 20.6 Manual check of every screen in Urdu at 360 px width.
  - _Requirements: 6.1 to 6.7_

- [x] 21. History logic with property test
  - [x] 21.1 Write `src/core/history.ts`: `MAX_HISTORY = 20`, `addEntry(history, entry)` (newest first, at most 20, returns a new array), `parseHistory(raw)` (validates shape, returns `[]` on any error).
  - [x] 21.2 Write `src/core/history.test.ts`: for any sequence of adds, length is at most 20, order is newest first, and the kept entries are the last 20 added in reverse order; `parseHistory` returns `[]` for any garbage string and never throws; a `JSON.stringify` then `parseHistory` round trip keeps valid entries.
  - _Requirements: 7.1 to 7.3, 7.8, 10.2.4_

- [x] 22. History storage adapter
  - [x] 22.1 Write `src/adapters/historyStorage.ts`: key `cropdoc.history.v1`, all reads and writes in try/catch. On a quota error drop the oldest entry and retry once, then keep the history in memory.
  - [x] 22.2 Save an entry only when `decide` returns a diagnosis (label, confidence, thumbnail, timestamp).
  - _Requirements: 7.1, 7.4, 7.8, 4.6_

- [x] 23. History screen
  - [x] 23.1 List up to 20 entries with thumbnail, crop and result, and a date formatted for the selected language.
  - [x] 23.2 Tap an entry to open its Diagnosis screen from saved data (back returns to History).
  - [x] 23.3 "Clear history" with a confirmation step.
  - [x] 23.4 Add the History link on Home.
  - _Requirements: 1.6, 7.5 to 7.7_

- [ ] 24. Checkpoint: Tier 2 done
  - Run `npm test`, `npm run lint` and `npm run build`. Check English and Urdu, add 21 scans with the mock and confirm only 20 remain. Ask the user if questions come up.
  - Status: tests, `tsc -b`, lint and build pass. The 20-entry limit is covered by property tests, not by a browser run. Still open: the manual browser checks (20.6 and the 21-scan check), plus 14.4 and 17.3 from Tier 1.

## Tier 3: Leafy and offline (Requirements 8 and 9). Cuttable.

- [x] 25. Leafy default mascot
  - [x] 25.1 Write the `Leafy` inline SVG (ghost with a leaf, palette colours, round eyes, soft smile, never scary) with a `<title>` from i18n.
  - [x] 25.2 Show the single default (`happy`) Leafy on Home, Loading, Diagnosis and Retake. This is the fallback if the mood work is cut.
  - [x] 25.3 Put Leafy's line as a small second line under the clear label, in both languages.
  - _Requirements: 8.1, 8.3 to 8.5_

- [x] 26. Leafy moods with property test (cuttable)
  - [x] 26.1 Write `src/core/leafyMood.ts`: `pickMood(screen, decision?)` returns `happy` (Home), `thinking` (Loading), `celebrating` (healthy diagnosis), `concerned` (disease diagnosis), `oops` (Retake and Error).
  - [x] 26.2 Write `src/core/leafyMood.test.ts`: `pickMood` is total and deterministic for all screen and decision inputs, and a disease result is never `celebrating`.
  - [x] 26.3 Add the mood variants (eyes, mouth, leaf angle) to the SVG and use `pickMood` in the screens.
  - _Requirements: 8.2, 8.6, 11.1.2.2_

- [x] 26b. Execution verdict for incurable diseases (Doctor Blight; rules in `.kiro/steering/product.md`)
  - [x] 26b.1 `INCURABLE_LABELS` (fixed list of the two virus labels) and `isIncurable(label)` in `src/data/classes.ts`, with tests.
  - [x] 26b.2 `EXECUTION_THRESHOLD = 0.85` and an extended `decide()`: retake below 0.70 (no label), execution for an incurable label at 0.85 or higher, a normal diagnosis with `confirmWithOfficer` for an incurable label from 0.70 to 0.85. Property tests over all 15 labels and every confidence, including both boundaries and NaN.
  - [x] 26b.3 Screen flow and mood: new `execution` screen reachable only from Loading, `pickMood` is `concerned` for it, the history saves it, and a saved scan re-derives its verdict with `decide()`.
  - [x] 26b.4 English and Urdu wording in both i18n tables (title, doctor's sentence, seal word, four Quarantine Orders, confirm line), covered by the parity test.
  - [x] 26b.5 `DoctorBlight` (inline SVG, stacked amber and red lens layers), `WaxSeal` (icon and text), `ExecutionScreen` (Quarantine Orders first, officer line last) and the confirm line on `DiagnosisScreen`.
  - [x] 26b.6 `execution.css`: finished look by default; about 1.5 s CSS-only sequence that plays once, only under `prefers-reduced-motion: no-preference`. Tests: keyframes animate only opacity and transform, timing, no replay for saved scans, bone-on-wax contrast of at least 4.5:1.
  - [ ] 26b.7 Manual check on a real phone with a real virus-leaf photo (the model must give 85% or more), in English and Urdu, with reduced motion on and off.
  - _Steering: Doctor Blight and the Execution verdict_
- [ ] 27. PWA manifest and install (cuttable)
  - [ ] 27.1 Add `public/manifest.webmanifest` (name, icons 192 and 512, `theme_color #3E8E5A`, `background_color #F4F7F5`, `display: standalone`, `start_url` and `scope` relative so they work under any `BASE_URL`) and link it in `index.html` with a relative href.
  - _Requirements: 9.1_

- [ ] 28. Cache URL selection with property test (cuttable)
  - [ ] 28.1 Write the pure function `selectCacheUrls(urls, origin)` in `src/core/cacheUrls.ts`. It keeps only same-origin URLs for the app shell, fonts, model files, `labels.json` and treatments.
  - [ ] 28.2 Write `src/core/cacheUrls.test.ts`: the result never contains a URL from another origin; the result is a subset of the input; the function is idempotent.
  - _Requirements: 9.2_

- [ ] 29. Hand-written service worker (cuttable)
  - [ ] 29.1 Write `public/sw.js` with the Cache API (no `vite-plugin-pwa`, no Vite downgrade). Versioned cache name. Precache the app shell, fonts, `model/model.json`, the weight files and `model/labels.json`, with URLs resolved relative to the worker's own location so it works under any `BASE_URL`. Cache hashed build assets on first fetch. Serve cache-first with network fallback. Delete old caches on `activate`. A new version applies on the next load so an open session is not broken.
  - [ ] 29.2 Register the worker in `src/main.tsx` in production builds only, with the URL built from `BASE_URL`.
  - [ ] 29.3 When the model is not cached and the device is offline, show "Connect once to download the model" (English and Urdu).
  - [ ] 29.4 Manual check: load once online, switch to airplane mode, reload, and complete a scan.
  - [ ] 29.5 Checkpoint: run `npm test`, `npm run lint` and `npm run build`. If Tier 3 was cut, confirm the app still works online.
  - _Requirements: 9.2 to 9.6_

## Final task

- [ ] 30. Verify the deployed build uses the real model
  - [ ] 30.1 Copy the Colab output into `public/model/` (`model.json`, weight files, `labels.json`). Confirm `labels.json` has 15 entries and the names match `src/data/classes.ts` and the `treatments.json` keys. Update those keys if the names differ.
  - [ ] 30.2 Build (`npm run build`) and deploy to an HTTPS static host. If the host serves the app from a sub-path, set Vite `base` to match and confirm model, labels and fonts still load.
  - [ ] 30.3 Open the deployed URL on a real phone. Confirm: no "Demo mode" note appears, and the console or network panel shows `model.json` loaded and `TfjsPredictor` in use (`predictor.kind === 'tfjs'`).
  - [ ] 30.4 Scan a clear leaf of each crop (Tomato, Potato, Pepper): the diagnosis is sensible and confidence is 70% or higher. Scan a non-leaf object: the Retake screen appears with no diagnosis. Scan a portrait photo: it is not rotated.
  - [ ] 30.5 Confirm there are no uploads: the network panel shows no request carrying the photo, and no request to another origin.
  - [ ] 30.6 If Tier 3 was kept: with airplane mode on, reload and scan again with the real model.
  - [ ] 30.7 Run `npm test` one last time. Report anything that could not be verified.
  - _Requirements: 3.3, 2.6, 2.7, 2.8, 9.3, 11.1.3, 11.4_
