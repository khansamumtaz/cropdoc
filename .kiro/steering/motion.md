# CropDoc Motion Spec: Doctor Blight

Every animation here must **explain state** (examining, healthy, plague, incurable, unclear). Nothing moves only for decoration. The style is anime-like: a short **anticipation** (a small pull-back), a hard **impact**, then a soft **settle** with a little overshoot. Fast in, slow out. Glow and light do most of the work, not big movements.

Companion: `specs.md` (behaviour, verdict logic, screens).

---

## 1. Tokens (put in `src/ui/theme/tokens.css`)

```css
:root {
  /* durations */
  --t-instant: 90ms;
  --t-fast: 180ms;
  --t-base: 300ms;
  --t-slow: 500ms;
  --t-reveal: 1500ms;

  /* easings */
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);       /* fast in, slow settle */
  --ease-snap: cubic-bezier(0.2, 0.9, 0.2, 1.25);  /* overshoot, the anime "pop" */
  --ease-in-hard: cubic-bezier(0.6, 0, 0.9, 0.4);  /* accelerates into an impact */
  --ease-soft: cubic-bezier(0.45, 0, 0.55, 1);     /* idle loops */

  /* glow colours */
  --lens-amber: #E8A33D;  --lens-amber-hot: #FFE3A3;
  --lens-green: #6FBF73;  --lens-green-hot: #C8F7C5;
  --lens-red:   #9E2A22;  --lens-red-hot:   #FF6B5E;

  /* direction helper: 1 in LTR, -1 in RTL (used for sideways motion) */
  --dir: 1;
}
[dir="rtl"] { --dir: -1; }
```

Use `calc(var(--dir) * 24px)` for any sideways translate so Urdu mirrors.

## 2. Safety and performance rules (hard rules)

1. **Photosensitivity:** never more than 3 flashes in any one second. Only **one** full-screen impact flash exists (Execution), it lasts 70 ms, and its opacity never exceeds 0.35. It never repeats. No strobing, no rapid red/white alternation.
2. **Animate only `transform`, `opacity` and (sparingly) `filter`.** Never animate width, height, top, left, margin, box-shadow on large areas, or `backdrop-filter`. A test reads the motion CSS and fails if a `@keyframes` block animates anything else.
3. **One heavy effect at a time.** Glow comes from stacked pre-drawn radial-gradient layers whose opacity is cross-faded, not from animating blur radius. `filter: drop-shadow` is allowed only on the small lens elements.
4. **Particles:** at most 12 elements, CSS only, removed from the DOM when finished.
5. **No JavaScript animation loops** (no `requestAnimationFrame` loops). CSS keyframes and transitions only. JS may only add or remove classes and set `data-*` attributes.
6. **Run-once sequences** play once per scan (key the component by scan id so a new scan restarts it) and end in a stable, readable state. Nothing that reads the result may depend on an animation having finished.
7. **Minimum visible Loading time is 700 ms** (so the scan animation never just flashes). Never add more delay than that. Results must not wait for effects.
8. **No sound unless the user opts in** (section 9).
9. Under `@media (prefers-reduced-motion: reduce)` and when `data-motion="off"`, apply section 3.

## 3. Motion levels

Three levels, stored on `<html data-motion="full|lite|off">`.

| Level | What stays | What is removed |
| --- | --- | --- |
| `full` | Everything in this file | nothing |
| `lite` | Mascot state changes, lens colour changes, one fog layer, stamp and card entrances (shorter), no particles | particles, second fog layer, glints, rings, shake, vignette pulse, ink splatter |
| `off` | Final states only. Lens colour, seal, card and text appear instantly or with a 100 ms opacity fade | all transforms, loops and sequences |

Meaning must survive at `off`: lens colour still changes (amber, green, red), the seal and its text still appear, the verdict text is unchanged.

Pure function in `src/core/motionLevel.ts`:

```ts
export type MotionLevel = 'full' | 'lite' | 'off';
export function pickMotionLevel(input: {
  prefersReducedMotion: boolean;
  userChoice: MotionLevel | 'auto';
  cores?: number;      // navigator.hardwareConcurrency
  memoryGb?: number;   // navigator.deviceMemory, may be undefined
}): MotionLevel;
```

Rules: reduced motion always gives `off`, even if the user chose `full`. An explicit user choice of `off` or `lite` is respected. On `auto`, use `lite` when `cores <= 4` or `memoryGb <= 2`, otherwise `full`. Property tests: total over all inputs, never `full` when reduced motion is on, deterministic.

Add a small "Effects: Full / Light / Off" control (text label, not just an icon) in the settings area next to the language switch. Remember it in localStorage (`cropdoc.motion`).

## 4. The mascot: Doctor Blight (`DoctorBlight.tsx`, inline SVG)

Original character: a gothic bird-beak mask with a green herb leaf tucked in the beak, two round glowing lenses, a wide-brim hat, a hooded cloak. Not a copy of any game or film character. Include an accessible `<title>` (English and Urdu) that names the current mood.

**Layers (give each an id/class so CSS can target it):**

```
svg.doctor[data-mood]
  g.cloak          (sways)
  g.hat            (tilts)
  g.mask           (breathes, tilts)
    path.beak
    path.beak-leaf
    g.lens.lens-left
      circle.lens-base        dark glass
      circle.glow.glow-amber  stacked, opacity-driven
      circle.glow.glow-green
      circle.glow.glow-red
      circle.pupil-slit       thin vertical slit, scaleY for squint
      g.glint                 4-point star, hidden by default
      circle.ring             shockwave ring, hidden by default
    g.lens.lens-right         (same structure)
```

SVG transform setup (required so scale and rotate pivot correctly):

```css
.doctor * { transform-box: fill-box; transform-origin: center; }
.doctor .hat { transform-origin: 50% 100%; }
```

**State is driven by `data-mood` on the root** (set from `pickMood(verdict)`): `examining`, `scanning`, `pleased`, `grave`, `sentencing`, `foggy`, `dim`. CSS selects on it:

```css
.doctor .glow { opacity: 0; }
.doctor[data-mood="examining"] .glow-amber,
.doctor[data-mood="scanning"]  .glow-amber,
.doctor[data-mood="grave"]     .glow-amber { opacity: 1; }
.doctor[data-mood="pleased"]    .glow-green { opacity: 1; }
.doctor[data-mood="sentencing"] .glow-red   { opacity: 1; }
.doctor .glow { transition: opacity var(--t-slow) var(--ease-soft); }
```

Per-mood pose:

| Mood | Lens colour | Pose |
| --- | --- | --- |
| `examining` | soft amber | upright, slow breathing |
| `scanning` | bright amber | leans forward 3 degrees, lenses brighter |
| `pleased` | green with hot centre | head tilts up 2 degrees, lenses fully open |
| `grave` | amber, squinted | leans in, slit scaleY 0.6, hat tilts down 3 degrees |
| `sentencing` | red, slow pulse | still, hat tilted down 5 degrees, candle gone |
| `foggy` | dull grey-amber, low opacity | head tilts sideways 4 degrees, fog over lenses |
| `dim` | grey, no glow | slight droop |

## 5. Sequences

Times are from the start of the sequence (t0 = the moment the verdict is known and the result screen mounts). "Layer" names refer to section 4. All sequences are CSS keyframes started by adding class `.play` once.

### S1. Home idle (loops, `full` and `lite`)

| Element | Motion | Duration | Easing |
| --- | --- | --- | --- |
| Fog layer A | translateX drift, 0 to -8% | 60 s linear, alternate | linear |
| Fog layer B (`full` only) | translateX drift, 0 to 6%, slightly lower opacity | 90 s linear, alternate | linear |
| Candle flame | scaleY 0.94 to 1.06 plus slight rotate, uneven keyframes so it never looks like a loop | 3.1 s | ease-soft |
| Candle glow | opacity 0.55 to 0.9 | 3.1 s | ease-soft |
| Doctor breathing | `.mask` scaleY 1 to 1.015 | 4 s | ease-soft |
| Cloak sway | `.cloak` skewX 0 to 1deg | 6 s | ease-soft |
| Lens idle | `.glow-amber` opacity 0.75 to 1 | 3.2 s | ease-soft |
| Primary button lantern glow | radial layer behind the button, opacity 0.5 to 0.9 | 3 s | ease-soft |

### S2. Photo chosen to Loading (transition, 350 ms)

1. t0 to 200: Home content fades out and rises 8 px (`--ease-out`).
2. t0 to 350: doctor gets mood `scanning` (leans forward, anticipation). Lenses brighten.
3. t150 to 350: the photo preview fades in with a corner-bracket reticle that **snaps** in (scale 1.15 to 1, `--ease-snap`, 200 ms).

### S3. Loading scan (loops until the result, minimum 700 ms visible)

| Element | Motion | Duration |
| --- | --- | --- |
| Scan beam | a thin amber gradient bar sweeps across the photo with translateX (`calc(var(--dir) * ...)`, so it sweeps right to left in Urdu), then returns | 1.4 s loop, ease-soft |
| Lenses | `.glow-amber` opacity 0.85 to 1, offset 180 ms between left and right so they seem to track | 0.7 s loop |
| Candle | small candle in the corner bobs (translateY 0 to -3 px) | 1.6 s |
| Status text | "Examining the leaf" with three dots that fade in one by one (opacity steps, not a typewriter that changes layout width) | 1.2 s loop |

Stop all loops as soon as the verdict mounts.

### S4. HEALTHY reveal: the green-eye power-up (about 1.8 s, plays once)

This is the signature moment: the lenses ignite green like an anime power-up.

| t (ms) | What happens | How |
| --- | --- | --- |
| 0 | **Anticipation:** both lenses drop to near-dark | `.glow` opacity to 0.15, scale 0.4, 120 ms |
| 120 | **Ignition:** green core flares, overshoots, settles | `lens-ignite` keyframes: scale 0.4 to 1.25 to 0.96 to 1, opacity to 1, 380 ms, `--ease-snap` |
| 120 | Hot centre: a small `--lens-green-hot` dot at the middle of each lens | opacity 0 to 1, 200 ms |
| 160 | **Shockwave ring** leaves each lens | `ring-burst`: scale 0.3 to 2.2, opacity 0.8 to 0, 520 ms, ease-out |
| 200 | **Glint:** a 4-point star pops on each lens | `glint-pop`: scale 0 to 1.2 to 0.8, rotate 0 to 45deg, opacity 0 to 1 to 0, 450 ms |
| 260 | **Light streaks:** a thin horizontal green line extends from each lens | scaleX 0 to 1 then opacity to 0, 320 ms, `--ease-out` (anime "lens flare") |
| 300 | **Spores:** up to 10 small green leaf-spores float up from the beak leaf | `spore-rise`, staggered 60 ms, each 1.4 to 1.8 s, `--drift` set per particle |
| 300 | Doctor pose: head tilts up 2 degrees, hat lifts 2 degrees | transition 400 ms, ease-out |
| 450 | **Result card** slides up with a small overshoot | translateY 28 px to 0, opacity 0 to 1, 450 ms, `--ease-snap` |
| 700 | **Green seal** presses on softly (no shake), shows the confidence % and "CLEAR" with a leaf icon | scale 1.3 to 1, opacity 0 to 1, 260 ms, `--ease-out` |
| 900 | Care tips fade in, 80 ms stagger, quill-reveal (see S8) | |
| after | Idle: lenses glow pulses slowly (opacity 0.85 to 1) | 2.4 s loop |

Keyframes to start from:

```css
@keyframes lens-ignite {
  0%   { opacity: .15; transform: scale(.4); }
  45%  { opacity: 1;   transform: scale(1.25); }
  70%  { opacity: 1;   transform: scale(.96); }
  100% { opacity: 1;   transform: scale(1); }
}
@keyframes ring-burst { 0% { opacity: .8; transform: scale(.3); } 100% { opacity: 0; transform: scale(2.2); } }
@keyframes glint-pop {
  0%   { opacity: 0; transform: scale(0) rotate(0); }
  40%  { opacity: 1; transform: scale(1.2) rotate(25deg); }
  100% { opacity: 0; transform: scale(.8) rotate(45deg); }
}
@keyframes spore-rise {
  0%   { opacity: 0; transform: translate(0, 0) scale(.6); }
  20%  { opacity: .9; }
  100% { opacity: 0; transform: translate(var(--drift, 12px), -90px) scale(1); }
}
```

### S5. PLAGUE FOUND (curable disease, about 1.6 s, plays once)

Tone: grave and serious, not terrifying.

| t (ms) | What happens | How |
| --- | --- | --- |
| 0 | **Lens stutter:** amber flickers twice (only two flickers) | opacity 1 to 0.5 to 1 to 0.5 to 1 over 560 ms (steps, never faster than 3 per second) |
| 200 | **Squint:** pupil slits narrow, doctor leans in, hat tilts down 3 degrees | slit scaleY 1 to 0.6, 220 ms ease-out |
| 300 | Ember glow steadies behind the lenses | `.glow-amber` opacity to 1 |
| 400 | Result card rises (heavier: less overshoot) | translateY 24 px to 0, 420 ms, `--ease-out` |
| 650 | **Amber seal stamps** with "PLAGUE" and the confidence % | scale 1.35 to 1, opacity 0 to 1, 200 ms `--ease-in-hard`, then a tiny shake: translateX 0, -4, 3, -2, 0 px over 220 ms |
| 900 | Severity badge fades in (text plus icon plus amber) | 200 ms |
| 1000 | **Quarantine Orders** appear line by line (S8) | 80 ms stagger |
| after | Idle: ember pulse, slow | 3 s loop |

### S6. INCURABLE: the Execution verdict (about 1.5 s, plays once)

Only for the two incurable labels at confidence 0.85 or more. No gore, no blood: plants and ink only.

| t (ms) | What happens | How |
| --- | --- | --- |
| 0 | **Hush:** fog slows to half speed, the vignette tightens | vignette layer opacity 0.5 to 0.85, 400 ms, ease-soft |
| 0 | **Candle snuffs out**, a thin smoke wisp rises | flame scaleY 1 to 0 in 180 ms, glow opacity to 0, wisp translateY -20 px and fade, 700 ms |
| 300 | **Lenses turn red slowly** (cross-fade, not a flash) | `.glow-amber` opacity to 0 and `.glow-red` to 1 over 500 ms, ease-soft |
| 500 | Hat tilts down 5 degrees, doctor goes still | 300 ms ease-out |
| 700 | Result card rises (slow, no overshoot) | 450 ms ease-out |
| 850 | **Seal drops from above** | `seal-drop`: translateY -140 px to 0, scale 1.15 to 1, **accelerating** (`--ease-in-hard`), 250 ms |
| 1100 | **IMPACT** (the frame the seal lands) | see below |
| 1100 | Seal text "INCURABLE" slams in | scale 1.4 to 1, letter-spacing tightens, 220 ms `--ease-snap` |
| 1350 | Settle: shake ends, ring fades, ink dots fade | |
| 1500 | **Quarantine Orders** appear first (uproot, bag and destroy, wash hands and tools, check nearby plants), then the officer line last | S8 |
| after | Idle: red lens heartbeat, glow opacity 0.8 to 1 | 1.8 s loop |

Impact (all at t1100, together, in one beat):
- **Card shake:** translateX 0, -6, 5, -3, 2, 0 px over 240 ms (one cycle only).
- **Impact flash:** one overlay at opacity 0.35 for 70 ms, then 0. Plays once. Disabled in `lite` and `off`.
- **Shockwave ring** from the seal: scale 0.3 to 2.4, opacity 0.6 to 0, 500 ms.
- **Ink dots:** up to 10 small dark-ink dots (colour `#1A1612`) burst outward 20 to 50 px and fade, 450 ms. Never red.
- Optional sound: wooden gavel thud (only if sound is on).

### S7. RETAKE: the fog (about 1.2 s, plays once)

| t (ms) | What happens | How |
| --- | --- | --- |
| 0 | A fog layer thickens over the photo thumbnail | opacity 0 to 0.85, 600 ms, ease-soft |
| 100 | Lenses dim to grey-amber and flicker **once** | opacity 1 to 0.5 to 0.8, 300 ms |
| 200 | Doctor tilts his head 4 degrees, confused | 350 ms ease-out |
| 500 | Text and the three tips fade in, 80 ms stagger | |
| after | Idle: fog drifts slowly over the thumbnail | 20 s loop |

The fog is the reason: "the doctor cannot see." It teaches the user to retake with better light.

### S8. Quarantine Orders: quill reveal

Each numbered step reveals as if written: `clip-path: inset(0 100% 0 0)` to `inset(0 0 0 0)` over 260 ms, 80 ms stagger between steps. In RTL use `inset(0 0 0 100%)` to `inset(0)` so it writes from right to left (use the `[dir="rtl"]` selector). The step text is in the DOM and readable from the start for screen readers. Under `lite` and `off` the steps simply appear.

### S9. Error

Lenses go grey with no glow, the doctor droops, fog drifts slowly. No sequence, no flicker. The text and the way back are the focus.

### S10. History list

Cards enter with 50 ms stagger (opacity and translateY 10 px, 250 ms ease-out). Each card is tilted a fixed small amount (between -1.2 and 1.2 degrees, derived from the entry id so it is stable) like a pinned patient note. Pressing a card: scale 0.98, 90 ms.

## 6. Ambient and global layers (all levels except `off`)

| Layer | Spec |
| --- | --- |
| Background | `#0E1210` with a faint film-grain overlay (a small repeating SVG or data-URI noise, opacity 0.05, no animation) |
| Vignette | radial-gradient layer, fixed position, opacity 0.5 (0.85 during Execution) |
| Fog | two translated gradient layers (one in `lite`), pointer-events none |
| Candle | small flame in a fixed corner on Home and Loading |

Keep all of these `position: fixed; pointer-events: none` and behind the content (low z-index) so they never block taps or reduce text contrast. The text contrast test is measured against the card and button backgrounds, not the fog.

## 7. Micro-interactions

| Control | Motion |
| --- | --- |
| Any button press | scale 0.97 and an inner glow, 90 ms in, 180 ms out (`--ease-out`) |
| Primary button hover or focus | lantern glow brightens; focus ring stays visible and high contrast (never removed) |
| Language switch | content cross-fades over 150 ms. No sliding, no layout jump |
| Screen change | outgoing fade plus 8 px rise (180 ms), incoming fade plus 12 px rise (240 ms) |
| Clear history confirmation | dialog scales 0.95 to 1 with fade, 180 ms |

## 8. Right-to-left rules

- Sideways motion uses `calc(var(--dir) * value)`. The scan beam, quill reveal and any slide mirror in Urdu.
- Vertical motion (rise, seal drop, spores) does not change.
- The doctor SVG is **not** mirrored (the character stays the same); only its caption text flips.
- The seal text uses the Naskh font in Urdu, with no letter-spacing changes (letter-spacing breaks Arabic-script joining). In Urdu the INCURABLE slam animates scale only.

## 9. Sound (optional, off by default)

A small "Sound: Off/On" toggle with a text label, remembered in localStorage (`cropdoc.sound`). Three short bundled files, each under 30 KB, no network requests: `candle.mp3` (soft flicker, Home), `chime.mp3` (a glassy chime on Healthy), `gavel.mp3` (wooden thud on Execution). Play only after a user gesture (the scan tap), at low volume. Never autoplay. If it is cut, nothing else is affected.

## 10. Implementation map

```
src/ui/theme/tokens.css        tokens from section 1
src/ui/theme/motion.css        all @keyframes and sequence classes
src/ui/theme/layers.css        fog, vignette, grain, candle
src/ui/components/DoctorBlight.tsx    SVG, props: mood, playKey
src/ui/components/WaxSeal.tsx         props: variant 'clear' | 'plague' | 'incurable', percent
src/ui/components/Fog.tsx, Candle.tsx, Spores.tsx, InkBurst.tsx, ScanBeam.tsx
src/ui/components/MotionControl.tsx  Full / Light / Off
src/core/motionLevel.ts        pickMotionLevel (+ test)
src/core/leafyMood.ts          rename to doctorMood.ts, pickMood(verdict) (+ test)
```

How sequences start: the result screen renders `<section className="result" data-verdict="healthy|plague|incurable|retake" key={scanId}>` and adds `.play` on mount. CSS selects `[data-verdict="healthy"].play .lens-left .glow-green { animation: lens-ignite ... }` and so on. Use `animation-fill-mode: both` so the final state holds.

## 11. Tests and acceptance checklist

Automated (Node):
- `pickMotionLevel` properties (section 3).
- `pickMood` is total and deterministic for every verdict, and maps verdicts as in `specs.md` section 5.
- A file-reading test over `motion.css`: every `@keyframes` block animates only `transform`, `opacity` or `filter`, and no animation duration exceeds 2 s except ambient loops.
- A file-reading test: the motion CSS contains a `prefers-reduced-motion` block, and a `[data-motion="off"]` block that disables every `animation` and `transition` on `.doctor` and `.result`.
- Contrast test for the seal text (bone `#EDE6D6` on wax red `#9E2A22`) and parchment text on parchment: at least 4.5:1.
- i18n parity test still passes with the new keys.
- Render tests: result screens contain the verdict text and the officer line last, whatever the motion level.

Manual (record screenshots or a short screen capture of each):
- [ ] Healthy: lenses ignite green, ring, glint, spores, green seal. Looks great at 360 px width.
- [ ] Plague found: two flickers, squint, amber stamp with a tiny shake, orders write in.
- [ ] Incurable: candle snuffs, lenses fade to red, seal drops, one impact beat, orders first. Only one flash, and it is dim.
- [ ] Retake: fog thickens, the three tips are readable.
- [ ] Urdu: every sequence mirrors correctly, no clipped text, Naskh font on seal.
- [ ] Reduced motion (Windows "Show animations" off): everything is a static final state, meaning intact.
- [ ] Effects set to Light and Off on a phone: smooth, no jank.
- [ ] No console errors, no layout shift when sequences start.

## 12. What to cut first if time runs short

1. Sound.
2. Second fog layer, film grain.
3. Ink dots and the impact flash.
4. Light streaks and glints (keep the lens ignite and the ring).
5. History tilt and stagger.
6. The effects control (keep `prefers-reduced-motion` and `pickMotionLevel`).

**Never cut:** the lens colour change per verdict, the seal with text, reduced-motion support, and the rule that results never wait for effects.
