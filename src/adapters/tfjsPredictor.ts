import type * as TF from '@tensorflow/tfjs'
import { assetUrl } from '../core/assetUrl'
import { assertLabelCount, parseLabelsJson } from '../core/labels'
import { INPUT_SIZE } from '../core/normalise'
import { argmaxTop1 } from '../core/topk'
import type { Prediction, Predictor } from '../core/types'

type TfModule = typeof TF

/** Length of the model input: 224 * 224 * 3 floats. */
export const INPUT_LENGTH = INPUT_SIZE * INPUT_SIZE * 3

/** The model, TensorFlow.js or labels.json could not be loaded or run. */
export class ModelLoadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'ModelLoadError'
  }
}

/** Use WebGL when it works, otherwise the plain CPU backend. */
async function selectBackend(tf: TfModule, preferred: 'webgl' | 'cpu'): Promise<void> {
  if (preferred === 'webgl') {
    try {
      if (await tf.setBackend('webgl')) {
        await tf.ready()
        return
      }
    } catch {
      // WebGL is not available. Fall through to the CPU backend.
    }
  }
  await tf.setBackend('cpu')
  await tf.ready()
}

async function fetchLabels(): Promise<string[]> {
  let raw: unknown
  try {
    const response = await fetch(assetUrl('model/labels.json'))
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    raw = await response.json()
  } catch (cause) {
    throw new ModelLoadError('labels.json could not be loaded.', { cause })
  }
  const labels = parseLabelsJson(raw)
  if (labels === null) {
    throw new ModelLoadError('labels.json must be a list of class names.')
  }
  return labels
}

async function loadModel(tf: TfModule): Promise<TF.GraphModel> {
  try {
    return await tf.loadGraphModel(assetUrl('model/model.json'))
  } catch (cause) {
    throw new ModelLoadError('The model could not be loaded.', { cause })
  }
}

/**
 * Run the model once on a [1, 224, 224, 3] float32 input and return the output scores.
 * `executeAsync` works for every graph model, including ones with dynamic ops.
 * Every tensor created here is disposed before returning, even on errors.
 */
async function runModel(tf: TfModule, model: TF.GraphModel, pixels: Float32Array): Promise<Float32Array> {
  const input = tf.tensor4d(pixels, [1, INPUT_SIZE, INPUT_SIZE, 3], 'float32')
  let output: TF.Tensor | TF.Tensor[] | undefined
  try {
    output = await model.executeAsync(input)
    const first = Array.isArray(output) ? output[0] : output
    return Float32Array.from(await first.data())
  } finally {
    input.dispose()
    if (output !== undefined) {
      for (const tensor of Array.isArray(output) ? output : [output]) tensor.dispose()
    }
  }
}

/**
 * The real predictor: a TensorFlow.js graph model (exported from a SavedModel) running in the browser.
 * Input [1, 224, 224, 3] float32 in [0, 1] (no preprocessing layer in the model).
 * Output: a softmax over the classes in labels.json. TensorFlow.js is loaded only when load() runs,
 * so demo mode (the mock) never downloads it.
 */
export class TfjsPredictor implements Predictor {
  readonly kind = 'tfjs'
  private tf: TfModule | null = null
  private model: TF.GraphModel | null = null
  private labels: string[] = []
  private loading: Promise<void> | null = null

  load(): Promise<void> {
    this.loading ??= this.doLoad().catch((error: unknown) => {
      this.loading = null
      throw error
    })
    return this.loading
  }

  private async doLoad(): Promise<void> {
    let tf: TfModule
    try {
      tf = await import('@tensorflow/tfjs')
    } catch (cause) {
      throw new ModelLoadError('TensorFlow.js could not be loaded.', { cause })
    }
    await selectBackend(tf, 'webgl')
    const labels = await fetchLabels()

    // Warm-up call on a zero input. It also tells us the real output length, for any model type.
    const zeros = new Float32Array(INPUT_LENGTH)
    let model = await loadModel(tf)
    let scores: Float32Array
    try {
      scores = await runModel(tf, model, zeros)
    } catch (webglError) {
      if (tf.getBackend() === 'cpu') {
        throw new ModelLoadError('The model could not run.', { cause: webglError })
      }
      // WebGL loaded but cannot run this model on this phone. Reload the model on the CPU backend.
      model.dispose()
      await selectBackend(tf, 'cpu')
      model = await loadModel(tf)
      try {
        scores = await runModel(tf, model, zeros)
      } catch (cpuError) {
        throw new ModelLoadError('The model could not run.', { cause: cpuError })
      }
    }

    assertLabelCount(labels.length, scores.length)
    this.tf = tf
    this.model = model
    this.labels = labels
  }

  async predict(pixels: Float32Array): Promise<Prediction> {
    const { tf, model } = this
    if (tf === null || model === null) {
      throw new ModelLoadError('predict() was called before load() finished.')
    }
    if (pixels.length !== INPUT_LENGTH) {
      throw new RangeError(`Expected ${INPUT_LENGTH} input values but got ${pixels.length}.`)
    }
    const scores = await runModel(tf, model, pixels)
    assertLabelCount(this.labels.length, scores.length)
    const { index, value } = argmaxTop1(scores)
    return { label: this.labels[index], confidence: value }
  }
}
