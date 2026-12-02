# CropDoc model files

Put the trained model here. No code change is needed: the app uses the real model when `model.json` is present, and shows "Demo mode" with a mock predictor when it is missing.

Files:

- `model.json` and the weight files (`group1-shard1of*.bin`, ...)
- `labels.json`

## Model format

- A TensorFlow.js **graph model** exported from a SavedModel. The app loads it with `tf.loadGraphModel`.
- Input: `[1, 224, 224, 3]`, float32, values in **[0, 1]**. The app only divides pixel values by 255. The model has **no** rescaling or preprocessing layer inside, so the training pipeline must use the same [0, 1] scaling.
- Images are resized with a plain stretch to 224x224 (no cropping, no padding). Use the same resize in training.
- Output: a softmax over 15 classes.

## labels.json

- A JSON list of the class names. The Colab notebook generates it from the same class list used for training.
- **The order must match the model output order.** The label at index `i` is the class for output `i`. The app can only check the count (it compares it with the length of a warm-up output), not the order.
- The 15 names are the PlantVillage strings, for example `Pepper,_bell___Bacterial_spot` and `Tomato___Spider_mites Two-spotted_spider_mite`. They must match the keys in `src/data/classes.ts` and `src/data/treatments.json`.

## Hosting

- The web server must send `model.json` with a JSON content type (`application/json`). The app treats an answer with another content type, such as `text/html`, as "model missing" and falls back to demo mode.
- Serve over HTTPS (needed for the camera and the offline service worker).
