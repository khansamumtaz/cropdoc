# CropDoc: Detailed Spec (Doctor Blight edition)

Companion file: `motion.md` (all animation and motion rules). Where this file and `motion.md` overlap, `motion.md` wins for anything about movement, and this file wins for behaviour and logic.

Hackathon: Kiroween 2026, category **Costume Contest** (a haunting, polished, unforgettable UI where the spooky elements enhance the app's function).

---

## 1. The product in one paragraph

CropDoc is a plant-disease scanner for small farmers. The user photographs one leaf. A model running inside the phone's browser names the disease and shows a short treatment plan in English or Urdu. The interface is a gothic plague-doctor story: **Doctor Blight** examines the leaf and delivers a verdict. Plant diseases are the "plague", and the doctor is the one who diagnoses it. Nothing is uploaded and no server is needed.

Pitch line: *"The plague doctor, for plant plagues."*

## 2. Who it is for, and the problem

- **Users:** small farmers and home growers with a low-end Android phone, often with weak or no internet, often reading Urdu.
- **Problem:** crop disease is noticed late, and expert advice is far away or costly. Up to 40% of global crops are lost to pests and disease each year (UN FAO estimate).
- **Promise (keep it narrow):** photograph a single leaf of tomato, potato or pepper, get a likely diagnosis and general care steps. It is a prototype, not a replacement for an agriculture officer.

## 3. Scope

**In scope (15 classes, PlantVillage names, exact strings):**

| Crop | Labels |
| --- | --- |
| Pepper | `Pepper,_bell___Bacterial_spot`, `Pepper,_bell___healthy` |
| Potato | `Potato___Early_blight`, `Potato___healthy`, `Potato___Late_blight` |
| Tomato | `Tomato___Bacterial_spot`, `Tomato___Early_blight`, `Tomato___healthy`, `Tomato___Late_blight`, `Tomato___Leaf_Mold`, `Tomato___Septoria_leaf_spot`, `Tomato___Spider_mites Two-spotted_spider_mite`, `Tomato___Target_Spot`, `Tomato___Tomato_mosaic_virus`, `Tomato___Tomato_Yellow_Leaf_Curl_Virus` |

The label strings are exact. Note the comma in `Pepper,_bell` and the space in the spider-mite label. Split labels on the first `___` only. The order above is the model's output order (index 0 to 14) and must never change.

**Out of scope:** other crops, accounts, any server or API, photo upload, other languages, severity estimation, and a custom live camera view (the browser's own camera handling through a file input is the decision).

## 4. The model contract

- Format: TensorFlow.js **graph model**, loaded with `tf.loadGraphModel` from `BASE_URL + "model/model.json"`. About 8.7 MB.
- Architecture: MobileNetV2 transfer learning, 15-class softmax.
- Input: `[1, 224, 224, 3]` float32, pixel values scaled to **[0, 1]** (a rescaling layer inside the model converts to what MobileNet needs). The photo is stretched to 224 by 224 with no cropping.
- Output: 15 probabilities. Top-1 is taken with the lowest index on ties.
- `labels.json` has 15 strings in output order. The app checks the label count against the real output length on load and refuses to show a diagnosis if they differ.
- The mock predictor is used **only** when `model.json` is missing (an HTML answer or 404). A real load failure shows the Error screen and never falls back silently.
- Honest limits (say these in the pitch): trained on clean PlantVillage lab photos, so field photos with other backgrounds will be less accurate. A softmax model can answer confidently for a photo that is not a leaf. The retake rule reduces this but does not remove it. Validation accuracy was about 94%. Report the held-out **test** accuracy once measured.

## 5. Verdict logic (single source of truth)

One pure function decides the verdict. The `retake` result carries **no label**, so the type system makes it impossible to show a diagnosis on a low-confidence scan.

Constants: `CONFIDENCE_THRESHOLD = 0.70`, `EXECUTION_THRESHOLD = 0.85`.
`INCURABLE = [Tomato___Tomato_mosaic_virus, Tomato___Tomato_Yellow_Leaf_Curl_Virus]` is a fixed list in `src/data/classes.ts`, with `isIncurable(label)`.

| Top-1 confidence | Label type | Verdict | Mood (mascot) | Theme colour |
| --- | --- | --- | --- | --- |
| below 0.70 | any | **Retake** (no label shown) | `foggy` | dull grey-amber |
| 0.70 or more | healthy | **Healthy** | `pleased` | green |
| 0.70 or more | curable disease | **Plague found** | `grave` | amber |
| 0.70 up to 0.85 | incurable disease | **Plague found** plus a line: confirm with an agriculture officer before removing the plant | `grave` | amber |
| 0.85 or more | incurable disease | **Execution** | `sentencing` | red (decoration only) |

Why 0.85 for execution: telling a farmer to destroy a plant is a bigger decision than a normal diagnosis, so it needs more certainty. The exact boundary values (0.70 and 0.85) count as the higher verdict. NaN confidence is treated as below 0.70.

Fiction note: the "doctor executes hopeless cases" idea comes from horror games and films, not from history. Real plague doctors diagnosed and recorded. Present it as fiction.

## 6. Screens

Every screen shows the **clear label first** and the themed line as a small second line, in both languages. A farmer must never have to decode a metaphor to understand the result.

| Screen | Clear label | Themed second line | Content | Mascot mood |
| --- | --- | --- | --- | --- |
| Home | Scan a Leaf | The doctor will see you now | Two large buttons (Take a Photo, Upload from Gallery, at least 56 px tall), History link, language switch, Demo note only when mock is active | `examining` |
| Loading | Examining the leaf | The doctor is looking closely | Photo preview, status text. Minimum visible time 700 ms so the animation never flashes | `scanning` |
| Healthy | Healthy | The field is clean | Crop, "Healthy", confidence %, care tips, Scan another leaf | `pleased` |
| Plague found | Disease detected | Plague found | Crop, disease, confidence %, severity badge (text plus icon plus colour), Treatment Plan, officer line last | `grave` |
| Execution | Incurable: remove the plant | The doctor's sentence: execution | Same as above, with Quarantine Orders first (uproot, bag and destroy, wash hands and tools, check nearby plants), officer line last | `sentencing` |
| Retake | Retake Photo | The doctor cannot see through the fog | Three tips (good light, one leaf only, fill the frame), big Retake button. No crop, disease or treatment anywhere | `foggy` |
| History | Scan History | Case files | Up to 20 entries, newest first, thumbnail, crop and result, date in the chosen language, Clear history with confirmation | `examining` |
| Error | Something went wrong | The doctor lost his lenses | Clear text (model failed to load, label mismatch, unreadable file) and a way back | `dim` |

Treatment heading: **Treatment Plan** with second line **Quarantine Orders** (healthy entries use **Care Tips**).

Result cards look like aged parchment with a wax seal showing the confidence percentage.

## 7. Language and right-to-left

- English and Urdu on every screen, switchable from every screen without a reload, remembered in localStorage.
- Urdu sets `dir="rtl"` and `lang="ur"`. Use CSS logical properties (`margin-inline-start`, `text-align: start`, `inset-inline-end`). Directional icons flip under `[dir=rtl]`.
- Fonts bundled locally so they work offline: a serif display font for English headings (for example Cinzel, subset) and **Noto Naskh Arabic** (subset) for Urdu.
- Every UI string exists in both tables. A test fails if the key sets differ or any value is empty.
- Dates use `Intl.DateTimeFormat` with `ur-PK` or `en-GB`.
- Draft Urdu for the themed lines (needs review by a native speaker before release):

| English | Urdu draft |
| --- | --- |
| Plague found | وبا کی تشخیص |
| The field is clean | کھیت صاف ہے |
| The doctor's sentence: execution | ڈاکٹر کا فیصلہ: خاتمہ |
| The doctor cannot see through the fog | دھند بہت گہری ہے، ڈاکٹر کو کچھ نظر نہیں آ رہا |
| Quarantine Orders | قرنطینہ کی ہدایات |
| Case files | کیس فائلیں |

## 8. Treatment text rules

- General and cautious only: remove infected leaves, avoid overhead watering, improve airflow, rotate crops, clean tools and hands.
- **No chemical names and no doses.** Tests scan for dose patterns (a number followed by ml, g, kg, l, ppm or %, including Urdu digits) and a short chemical blocklist.
- Every disease entry ends with the officer line ("Ask a local agriculture officer before using any spray." and its Urdu text) as a separate field, always rendered last. Healthy entries have care tips and no officer line.
- Viruses cannot be cured, so their entries say to remove and destroy the plant.
- The Urdu text must be reviewed by a native speaker before release.

## 9. Scan History

Only diagnoses are saved (never Retake). Entry: id, label, confidence, 96 px JPEG thumbnail (quality about 0.6), timestamp. Maximum 20, newest first, oldest dropped on the 21st. localStorage key `cropdoc.history.v1`. If storage is full, off or corrupted, the app keeps working with an empty or in-memory history. Tapping an entry reopens its result from saved data.

## 10. Accessibility and performance

- Text contrast at least 4.5:1. Buttons at least 56 px tall with text of 18 px or more. Amber and wax-seal red are never used as text colour.
- Meaning never depends on colour or motion alone: every verdict has text and an icon.
- All animation obeys `motion.md` (reduced motion, motion levels, photosensitivity limits).
- Works on a low-end phone: model loads in a few seconds, TensorFlow.js is loaded lazily on first scan, the UI shows the Loading screen while the model runs, and effects drop to a lighter level on weak devices.
- Images are never uploaded or stored anywhere except the 96 px thumbnail in localStorage.

## 11. Offline (priority 3, cuttable)

Web app manifest (theme colour and background from the palette), service worker caching the app shell, fonts, `model/*`, `labels.json` and treatments. If the model is not cached and the device is offline: "Connect once to download the model." If this tier is cut, nothing in tiers 1 and 2 may depend on it.

## 12. Palette

| Use | Colour |
| --- | --- |
| Background | `#0E1210` |
| Fog | `#2A332E` |
| Parchment card | `#E9DFC7`, text `#1A1612` |
| Bone text on dark | `#EDE6D6` |
| Amber (lenses, candle) | `#E8A33D` |
| Healthy green | `#6FBF73`, hot centre `#C8F7C5` |
| Wax-seal red | `#9E2A22` (decoration, and seal text only in bone `#EDE6D6`) |

The palette test checks the contrast of every text and background pair that is used.

## 13. Testing plan (fast-check, run in Node, no DOM)

| Property | Check |
| --- | --- |
| Verdict | For any confidence in [0,1] and any of the 15 labels: Retake iff confidence below 0.70 and then it carries no label. Execution iff the label is incurable and confidence is 0.85 or more. No curable or healthy label ever gets Execution. |
| Boundaries | 0.70 and 0.85 exactly go to the higher verdict. NaN goes to Retake. |
| Top-1 | The chosen index holds the maximum. Ties go to the lowest index. NaN is ignored. |
| Labels | All 15 labels parse to the right crop, condition and healthy flag. Unknown strings never throw. `assertLabelCount` throws exactly when lengths differ. |
| Normalisation | Every value in [0,1], output length is pixels times 3, a 224 by 224 image gives 150528 values. |
| History | At most 20, newest first, the kept entries are the most recent. Garbage input gives an empty list. |
| Treatments | One entry per label, English and Urdu, officer line last on diseases, no doses, no blocklisted chemicals. |
| i18n | English and Urdu key sets equal, no empty values. |
| Mood | `pickMood` is total and deterministic over every verdict. |
| Motion level | `pickMotionLevel` is total and never returns `full` when reduced motion is requested. |
| Keyframes | The motion CSS animates only `transform`, `opacity` and `filter` (a file-reading test). |

Screens get render tests (renderToStaticMarkup): Retake never contains a crop or disease name, and the officer line is last on disease and Execution screens. Visual checks are a manual checklist (see `motion.md`).

## 14. Delivery priorities

1. **Tier 1:** logic, screens, real model. Done.
2. **Tier 2:** English and Urdu, RTL, history. Done.
3. **Tier 3a:** Doctor Blight mascot, theme and the motion in `motion.md` (this is the Design score).
4. **Tier 3b (cuttable):** offline caching.
5. **Final:** deploy over HTTPS (Netlify or Vercel, which serve `model.json` as JSON), confirm the live app uses the real model with no Demo note, then record the demo video.

## 15. Definition of done

- `npm test`, `tsc -b`, `npm run lint` and `npm run build` all pass.
- Real model loaded in the deployed build, no "Demo mode" note.
- All five verdicts checked by hand in English and Urdu at 360 px width, and with reduced motion on.
- The Urdu text has been read by a native speaker.
- `.kiro/` (specs, steering, hooks) is committed and not ignored. Repo is public with the MIT licence visible.
