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

## Code rules
- TypeScript everywhere.
- Logic lives in small pure functions (for example the confidence check and label lookup).
- All pure logic gets property-based tests with fast-check (run with vitest).
