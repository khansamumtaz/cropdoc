# Design Document: CropDoc

## Overview

CropDoc is a single-page React + TypeScript + Vite app. All logic runs in the browser. TensorFlow.js runs the model. There is no server, no API key, and no photo upload.

Design goals:
1. Pure logic is separate from React and TensorFlow.js, so fast-check tests run in Node.
2. One `Predictor` interface with two implementations (real and mock). The UI never knows which is active.
3. The priority order from Requirement 11 shapes the layers. Priority 1 works with no PWA and no Leafy moods.

## Architecture

```mermaid
flowchart TD
    UI[React screens] --> Flow[useScan hook / scan flow]
    Flow --> Img[image.ts: resize + normalise]
    Flow --> Pred[Predictor interface]
    Pred --> Tfjs[TfjsPredictor]
    Pred --> Mock[MockPredictor]
    Flow --> Rules[confidence.ts / topk.ts / labels.ts]
    UI --> I18n[i18n: strings + dir/lang]
    UI --> Hist[history.ts + storage]
    Rules --> Treat[treatments.json]
    SW[Service worker, priority 3] -.precache.-> Model[public/model/*]
```

Layers:
- **Pure core** (`src/core/`): no DOM, no React, no TFJS. Fully unit and property tested.
- **Adapters** (`src/adapters/`): TFJS predictor, mock predictor, canvas image loading, localStorage.
- **UI** (`src/ui/`): screens, components, Leafy, i18n provider.

## Project structure

```
public/
  model/                 model.json, weights, labels.json (user-provided)
  fonts/                 NotoNaskhArabic subset (woff2)
  manifest.webmanifest   (priority 3)
src/
  core/
    confidence.ts        CONFIDENCE_THRESHOLD, decide()
    topk.ts              argmaxTop1()
    labels.ts            parseLabel(), lookupTreatment()
    normalise.ts         normalisePixels()
    history.ts           addEntry(), parseHistory()
    leafyMood.ts         pickMood()           (priority 3)
    types.ts
  adapters/
    predictor.ts         Predictor interface, createPredictor()
    tfjsPredictor.ts
    mockPredictor.ts
    imageLoader.ts       File -> ImageData 224x224, thumbnail
    historyStorage.ts    localStorage read/write with try/catch
  data/
    treatments.json
  i18n/
    strings.en.ts, strings.ur.ts, I18nProvider.tsx
  ui/
    screens/ Home, Loading, Diagnosis, Retake, History, ErrorScreen
    components/ BigButton, LanguageSwitch, Leafy, SeverityBadge, TreatmentList
    App.tsx, router state
  sw/ (priority 3) service worker config
```

## Components and interfaces

### Types (`core/types.ts`)

```ts
export interface Prediction { label: string; confidence: number } // confidence in [0,1]

export interface Predictor {
  readonly kind: 'tfjs' | 'mock';
  load(): Promise<void>;
  predict(pixels: Float32Array): Promise<Prediction>; // 224*224*3, values in [0,1]
}

export type Decision =
  | { kind: 'diagnosis'; prediction: Prediction }
  | { kind: 'retake'; confidence: number };

export interface ParsedLabel { crop: string; condition: string; isHealthy: boolean }
```

The predictor takes the normalised `Float32Array`, so normalisation stays pure and testable. `predict` returns the top-1 result.

### Confidence rule (`core/confidence.ts`)

```ts
export const CONFIDENCE_THRESHOLD = 0.7;
export function decide(p: Prediction): Decision {
  return p.confidence >= CONFIDENCE_THRESHOLD
    ? { kind: 'diagnosis', prediction: p }
    : { kind: 'retake', confidence: p.confidence };
}
```

The `retake` variant carries no label, so the UI cannot show a diagnosis by mistake. This is enforced by the type.

### Top-1 selection (`core/topk.ts`)

`argmaxTop1(scores: ArrayLike<number>): { index: number; value: number }`. Uses strict `>` while scanning from index 0, so ties keep the lowest index. Throws on an empty array. NaN scores are treated as lower than any number.

### Label lookup (`core/labels.ts`)

- `parseLabel(label)`: splits `Crop___Condition` (PlantVillage style, for example `Tomato___Late_blight`). `isHealthy` is true when the condition is `healthy` (case-insensitive). Unknown or malformed input returns `null`, never throws.
- `lookupTreatment(label, treatments)`: returns the entry or `null`. The UI shows the fallback message on `null`.
- Display names for crops and diseases come from the i18n tables, keyed by the label.

### Image normalisation (`core/normalise.ts`)

`normalisePixels(rgba: Uint8ClampedArray): Float32Array`. Drops alpha and maps each channel `v / 255`, giving length `224*224*3` for a 224x224 input. Every value is in [0, 1]. Values outside 0 to 255 are clamped first. Assumption: the Colab model is trained on inputs scaled to [0, 1]. The trainer must use the same scaling. This is documented in `public/model/README.md`.

### Image loader (`adapters/imageLoader.ts`)

Uses `createImageBitmap(file, { imageOrientation: 'from-image' })` so phone photos are not rotated, and a canvas to draw the bitmap at 224x224 with a plain stretch (`drawImage(bitmap, 0, 0, 224, 224)`, no cropping, no aspect-ratio padding, matching training), then `getImageData`. A second canvas makes the 96 px JPEG thumbnail (quality 0.6). This module is DOM-only and is not property tested.

### TfjsPredictor (`adapters/tfjsPredictor.ts`)

- `load()`: `tf.loadGraphModel(url('model/model.json'))` (graph model exported from a SavedModel) and `fetch(url('model/labels.json'))`, where `url()` builds paths from `import.meta.env.BASE_URL`. After load it runs one warm-up call on a zero tensor of shape `[1,224,224,3]`, reads the length of the output, and checks `labels.length === output length`. Using the real output works for any model type. A mismatch throws `LabelMismatchError`. Input is `[1,224,224,3]` float32 in [0,1], output is a softmax over 15 classes.
- `predict()`: wraps work in `tf.tidy`, builds a `[1,224,224,3]` tensor, runs the model, reads the scores with `dataSync`, calls `argmaxTop1`, and returns `{ label: labels[index], confidence }`. No tensor leaks.
- Uses the default WebGL backend and falls back to `cpu` if WebGL fails.

Note on label order: `labels.json` order must exactly match the model output order. The app can check only the count. The order must be verified by hand against the Colab class-index mapping before release.

### MockPredictor (`adapters/mockPredictor.ts`)

Deterministic. It hashes the pixel data (for example, the sum of sampled bytes modulo 3) to choose one of three canned results: high-confidence disease (0.92), high-confidence healthy (0.88), low confidence (0.41). It also exposes `setScenario()` for manual tests and unit tests.

### Predictor selection (`adapters/predictor.ts`)

`createPredictor()` sends a `HEAD` request to `url('model/model.json')`. If it succeeds, it returns `TfjsPredictor`. Otherwise it returns `MockPredictor`. If `TfjsPredictor.load()` throws a load error, the app shows the error screen and does not silently fall back. Only a missing model file triggers the mock. The app shows the small "Demo mode" note whenever `predictor.kind === 'mock'`.

A Vite dev server returns `index.html` with status 200 for missing files, so the check also requires a JSON content type and a parseable body.

### History (`core/history.ts`, `adapters/historyStorage.ts`)

```ts
export interface HistoryEntry { id: string; label: string; confidence: number; thumb: string; at: number }
export const MAX_HISTORY = 20;
export function addEntry(history: HistoryEntry[], e: HistoryEntry): HistoryEntry[] {
  return [e, ...history].slice(0, MAX_HISTORY);
}
export function parseHistory(raw: string | null): HistoryEntry[] // validates shape, returns [] on any error
```

`addEntry` is pure and returns a new array, newest first, at most 20. Storage code wraps `localStorage` in try/catch. On a quota error it drops the oldest entry and retries once, then keeps going in memory. Only diagnoses are saved.

### Treatments (`data/treatments.json`)

```json
{
  "Tomato___Late_blight": {
    "en": { "steps": ["Remove infected leaves.", "..."], "officer": "Ask a local agriculture officer before using any spray." },
    "ur": { "steps": ["..."], "officer": "..." }
  }
}
```

Rules enforced by tests:
- All 15 labels present, each with `en` and `ur`.
- Text stays general: removing infected leaves, avoiding overhead watering, improving airflow, rotating crops.
- No chemical names and no dose patterns (a number followed by ml, g, kg, l, ppm, %).
- Every disease entry has the `officer` line as the final line in both languages. It is a separate field, so the UI always renders it last. Healthy entries have care tips and no officer line.

Urdu text should be reviewed by a native speaker before release.

### i18n (`i18n/`)

- Two typed string tables with the same key type, so a missing key is a compile error. A test also compares the key sets at run time.
- `I18nProvider` stores `lang` in state and `localStorage`, and sets `document.documentElement.lang` and `dir` in an effect. No reload is needed.
- Layout uses CSS logical properties (`margin-inline-start`, `text-align: start`, `inset-inline-end`) so RTL mirrors for free. Directional icons (back arrow) get a `[dir=rtl]` flip.
- Dates use `Intl.DateTimeFormat` with `ur-PK` or `en-GB`.
- Font: Noto Naskh Arabic, subset to Urdu and basic Arabic-script ranges plus digits and punctuation, as woff2, loaded with `@font-face` from the `fonts/` folder under `BASE_URL` (set through a CSS variable or `new URL(..., import.meta.url)`, not a leading-slash path). Used only for Urdu text.

### Leafy (`ui/components/Leafy.tsx`, `core/leafyMood.ts`)

Inline SVG ghost with a leaf. The mood prop changes the eyes, mouth, and leaf angle.

```ts
export type Mood = 'happy' | 'thinking' | 'celebrating' | 'concerned' | 'oops';
export function pickMood(screen, decision?): Mood
```

Priority 3 behaviour: a single default Leafy (`happy`) is the fallback, so mood polish can be cut. The SVG has a `<title>` for accessibility, taken from i18n. Colours come from the palette (sage body, lavender accent, green leaf). No scary shapes: round eyes, soft smile, never red.

### Screens and navigation

State machine in `App.tsx` (no router library, to keep it small):

```mermaid
stateDiagram-v2
    [*] --> Home
    Home --> Loading: photo chosen
    Loading --> Diagnosis: confidence >= 0.70
    Loading --> Retake: confidence < 0.70
    Loading --> Error: load or predict failure
    Diagnosis --> Home: scan another
    Retake --> Home: Retake Photo
    Home --> History
    History --> DiagnosisSaved: tap entry
    DiagnosisSaved --> History
    Error --> Home
```

- **Home:** title "Scan a Leaf", two big buttons (camera uses `<input type="file" accept="image/*" capture="environment">`, gallery uses the same input without `capture`), History link, language switch, Leafy happy, "Demo mode" note when mock.
- **Loading:** Leafy thinking and a text status. The UI thread yields (`await` a frame) before heavy work so the screen paints.
- **Diagnosis:** crop, disease, confidence %, severity badge (green or amber, with text and icon), numbered treatment steps, officer line last, "Scan another leaf" button. A small Leafy line under the clear labels.
- **Retake:** Leafy oops, "Retake Photo" button, three tips. No crop, disease, or treatment appears.
- **History:** list of up to 20 entries, thumbnail, crop and result, date, "Clear history" with confirmation.
- **Error:** model load failed, label count mismatch, or an unreadable image. Clear text and a way back.

### Styling

Plain CSS with variables from the steering palette (`--bg #F4F7F5`, `--card #FFFFFF`, `--green #3E8E5A` for badges and accents, `--green-button #2F7A4B` for button backgrounds with white text (contrast about 5.2:1, at least 4.5:1), `--sage #CFE3D6`, `--lavender #B9A7E8`, `--amber #E8A33D`, `--error #D9534F`, `--text #24332B`). Buttons are at least 56 px tall with 18 px or larger text. Body text on cards uses `#24332B` on white or `#F4F7F5` (contrast above 10:1). White text on leaf green #3E8E5A is only about 4.1:1, so primary buttons use `--green-button` instead. Amber is never used as a text colour.

### PWA (priority 3, cuttable)

- `manifest.webmanifest` with name, icons, `theme_color #3E8E5A`, `background_color #F4F7F5`, `display: standalone`.
- Service worker: a small hand-written `public/sw.js` (scope and cached URLs relative to its own location, so it works under any `BASE_URL`) using the Cache API (decided: no `vite-plugin-pwa`, no time spent on plugin compatibility, and Vite is not downgraded). It precaches the app shell, `/fonts/*`, `/model/*`, `labels.json` and `treatments.json`, and serves cache-first with a versioned cache name. Hashed build assets are cached at runtime on first fetch. Old caches are deleted on `activate`.
- Offline and model not cached: the loader failure shows "Connect once to download the model".
- Because it is cuttable, nothing in priority 1 and 2 imports the PWA code.

## Data models

| Data | Shape | Storage |
| --- | --- | --- |
| Labels | `string[]`, index = model output index | `public/model/labels.json` |
| Treatments | map label → `{ en, ur }` | `src/data/treatments.json`, bundled |
| History | `HistoryEntry[]`, max 20, newest first | `localStorage` key `cropdoc.history.v1` |
| Language | `'en' \| 'ur'` | `localStorage` key `cropdoc.lang` |

## Error handling

| Case | Behaviour |
| --- | --- |
| Camera denied or no camera | Handled by the browser or phone (the camera button is a `capture` file input, no custom camera view). Gallery button always works |
| Model or labels fail to load | Error screen, no diagnosis |
| Label count differs from model output size | Error screen, no diagnosis (Requirement 2.7) |
| Unreadable or non-image file | Error message, return to Home |
| Prediction throws | Error screen |
| Confidence below 0.70 | Retake screen |
| Label has no treatment | Fallback message, no crash |
| localStorage full, off, or corrupted | App works, history empty or in memory |
| Offline, model not cached | "Connect once to download the model" |

## Testing strategy

Runner: `vitest run`. Property tests use fast-check with at least 100 runs each. Tests sit next to the pure modules (`*.test.ts`).

| Property | Module | Check |
| --- | --- | --- |
| Confidence threshold | `confidence.ts` | For any `c` in [0,1]: `decide` is `retake` iff `c < 0.7`. A `retake` result never carries a label. |
| Label lookup | `labels.ts` | For each of the 15 labels: correct crop, condition, healthy flag, and a treatment with non-empty `en` and `ur`. For any random string: no throw. |
| Top-1 selection | `topk.ts` | For any non-empty score array: the value at the chosen index is the max, and no lower index holds the same max. |
| History | `history.ts` | For any sequence of adds: length is at most 20, order is newest first, and the kept entries equal the last 20 added in reverse. `parseHistory` returns `[]` for any garbage string. |
| Normalisation | `normalise.ts` | For any RGBA bytes: all outputs in [0,1], output length is `pixels * 3`, and a 224x224 input gives 150528 values. |
| Treatment safety | `treatments.json` | Every disease entry ends with the officer line in both languages. No entry matches a dose pattern. No entry contains a word from a short chemical blocklist. |
| i18n parity | `strings.*` | Key sets of English and Urdu are equal and all values are non-empty. |
| Mood | `leafyMood.ts` | `pickMood` is total and deterministic over all screen and decision inputs. |

UI and TFJS adapters get a short manual checklist, not automated tests, to stay within 2 days: camera and gallery on a real phone, RTL layout, airplane-mode scan, Demo mode note shown with the mock.

## Delivery order (maps to Requirement 11)

1. **Priority 1:** core modules and tests, mock predictor, Home, Loading, Diagnosis, Retake, treatments.json (English and Urdu), basic styling.
2. **Priority 2:** i18n, RTL, Naskh font, history screen and storage.
3. **Priority 3 (cuttable):** Leafy mood polish, PWA caching.
4. **Final task:** drop the real model into `public/model/`, verify label order by hand, then verify that the deployed build uses `TfjsPredictor` and shows no "Demo mode" note.

## Open questions

Resolved:
- Export format (corrected): graph model exported from a SavedModel, loaded with `tf.loadGraphModel`. The label-count check compares `labels.length` with the output length of a warm-up call.
- Input scaling: float32 in [0, 1], no preprocessing layer in the model, so the app only divides by 255. Input shape `[1, 224, 224, 3]`, output is a softmax over 15 classes.
- Resize: plain stretch to 224x224, no cropping, to match training.
- Paths: every URL for the model, labels, fonts and data is built from `import.meta.env.BASE_URL`. No hard-coded leading-slash paths.
- `labels.json` is generated by the Colab notebook from the same class list used for training, so its order matches the model output. The app still checks the count.

Still open:
- Hosting: any static host with HTTPS (camera and service worker need it). Not decided.
