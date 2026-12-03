# CropDoc: Product Steering

## Product
CropDoc is a plant-disease scanner for small farmers. The user photographs a leaf. The app names the disease and gives a simple treatment plan.

Stack: React + TypeScript + Vite, TensorFlow.js.

## Hard rules
- Everything runs in the browser with TensorFlow.js. No server, no API keys, no uploaded photos.
- If model confidence is below 70%, show "Retake Photo" and never guess.
- Every screen works in English and Urdu, including right-to-left (RTL) layout for Urdu.
- Large buttons, high contrast, works on a low-end phone.

## UI style
Light, soft "friendly ghost" look. Not dark.

| Role | Color |
| --- | --- |
| Background | #F4F7F5 |
| Cards | #FFFFFF |
| Leaf green (primary) | #3E8E5A |
| Pale sage | #CFE3D6 |
| Lavender accent | #B9A7E8 |
| Warning amber | #E8A33D |
| Error red | #D9534F |
| Text | #24332B |

Mascot: "Leafy", a small friendly ghost with a leaf. Cute and never scary.

Wording: clear labels first. Ghost wording appears only as a small second line.

## Kiroween theme: The Haunted Field

Category: **Costume Contest**. The UI must be haunting but friendly, polished and memorable. Every spooky element must enhance function: it explains a state (scanning, healthy, disease found, retake, error) and is never just decoration.

### Look
- Keep the light, misty palette above. No dark backgrounds and no red horror imagery. (The one narrow exception is the wax seal and the lenses of Doctor Blight on the Execution verdict, see "Doctor Blight and the Execution verdict" below.)
- Add a soft **lavender-to-white mist gradient** for backgrounds and screen headers.
- Add a warm **lantern glow `#F6D58E`** as an accent (glows, highlights, borders, icons).
- Add **pale moon tones** for soft surfaces and highlights.
- The lantern glow is not a text colour. Text always uses `#24332B` (or white on `#2F7A4B`).

### Wording
- Clear label first, always. Ghost wording ("Leafy" voice) is a small second line under it.
- This applies in both English and Urdu. Every ghost line has an Urdu version.

### Motion and accessibility
- Respect `prefers-reduced-motion`: users who set it get **no animation** at all (no floating, glowing or pulsing). The screen must look complete without motion.
- Never rely on animation or colour alone to carry meaning. A state is always also shown with text and an icon or shape.
- Text contrast is at least **4.5:1** on every background, including the mist gradient and the lantern glow.
- Buttons are at least **56 px** tall.

### Leafy
- Leafy is a cute inline SVG ghost with a leaf, with no external image requests and an accessible text alternative.
- Moods: `happy`, `thinking`, `celebrating`, `concerned`, `oops`. Leafy is cute and never scary in every mood, including `concerned` and `oops`.
- The mood explains the state: `happy` on Home, `thinking` while scanning, `celebrating` for a healthy result, `concerned` for a disease result, `oops` for Retake and errors.

## Doctor Blight and the Execution verdict

Some diseases cannot be cured. For those, the app says so plainly and tells the farmer to remove the plant, so the disease does not spread. The theme wraps this in **Doctor Blight**, the plague doctor for plant plagues: a gothic bird-beak mask with a green herb leaf tucked in the beak, two round lenses, a wide-brim hat and a hooded cloak. He appears on the Execution verdict. Leafy stays `concerned` on that screen. The detailed rules for the whole Doctor Blight look are in `specs.md` and `motion.md` (same folder). This section is the Execution verdict only, and where it overlaps those files they win.

### Which diseases and when
- The incurable labels are a **fixed const list** in `src/data/classes.ts`: `Tomato___Tomato_mosaic_virus` and `Tomato___Tomato_Yellow_Leaf_Curl_Virus`. A pure function `isIncurable(label)` answers the question. Nothing else decides it.
- `EXECUTION_THRESHOLD = 0.85` is one constant, next to `CONFIDENCE_THRESHOLD = 0.70`. The boundary values count as the higher verdict. NaN counts as below 0.70.
- One pure function (`decide()`) turns a prediction into one of three results, so the type system still prevents a label on Retake:
  - confidence below 0.70: **Retake**, for every label. The result carries no label.
  - an incurable label from 0.70 up to (not including) 0.85: the **normal Diagnosis**, plus one extra line telling the user to confirm with a local agriculture officer before removing the plant.
  - an incurable label at 0.85 or higher: the **Execution verdict**.
  - every other label at 0.70 or higher: the normal Diagnosis.
- A label that is not incurable never gets the Execution verdict.

### Wording (English and Urdu, both i18n tables)
- Clear label first: "Incurable: remove the plant". Small second line: "The doctor's sentence: execution" (Urdu: ڈاکٹر کا فیصلہ: خاتمہ).
- **Quarantine Orders** come first: uproot the plant, bag and destroy it, wash hands and tools, check nearby plants.
- The "ask a local agriculture officer before using any spray" line stays **last**, as on every disease screen.
- Advice stays general and cautious. No chemical names and no doses.

### Look, and the one place red is allowed
- The seal is a small **wax-red** object (`#9E2A22`) with **bone** text (`#EDE6D6`). The contrast of bone text on the wax red is at least **4.5:1** (a test checks it).
- Doctor Blight's lenses are amber (`#E8A33D`) and turn red when the verdict is given.
- Red and amber are only used for those small objects. They are never a text colour and never a page or card background.
- **No gore, no blood, no bodies, no weapons.** Plants only. The "execution" is a wax seal stamped on a sentence.
- This is fiction (the idea comes from horror games and films, not history). Real plague doctors diagnosed and recorded.

### Motion and meaning
- About **1.5 seconds**, CSS only, **plays once**: the lenses change from amber to red, the wax seal drops and stamps down with a short shake, then the word INCURABLE (Urdu: ناقابل علاج) slams in on the seal.
- The lens colour change is a cross-fade of two stacked glow layers. Keyframes animate only `transform` and `opacity` (`motion.md` rule). No flash.
- Under `prefers-reduced-motion` the seal simply appears, with no motion. The finished state (red lenses, seal in place, word visible) is the default look. The animation is only added for users who have not asked for less motion.
- Meaning never depends on colour or motion: the seal has an icon and text, and the heading and second line say the same in words.
- Sideways motion (the shake) mirrors in Urdu. The seal text has no letter-spacing in Urdu (it breaks joining).
## Code rules
- TypeScript everywhere.
- Logic lives in small pure functions (for example the confidence check and label lookup).
- All pure logic gets property-based tests with fast-check (run with vitest).
