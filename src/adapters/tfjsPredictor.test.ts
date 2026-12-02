import fc from 'fast-check'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LabelMismatchError } from '../core/labels'
import { CLASS_LABELS } from '../data/classes'
import { INPUT_LENGTH, ModelLoadError, TfjsPredictor } from './tfjsPredictor'

// A fake TensorFlow.js. It records tensor creation and disposal and lets each test pick the scores.
const h = vi.hoisted(() => ({
  created: 0,
  disposed: 0,
  scores: [] as number[],
  webglAvailable: true,
  failRunOnWebgl: false,
  backend: 'none',
  modelLoads: 0,
  modelDisposals: 0,
  modelUrls: [] as string[],
}))

vi.mock('@tensorflow/tfjs', () => {
  const makeTensor = (values: number[]) => {
    h.created++
    return { data: async () => values, dispose: () => void h.disposed++ }
  }
  return {
    setBackend: async (name: string) => {
      if (name === 'webgl' && !h.webglAvailable) return false
      h.backend = name
      return true
    },
    ready: async () => {},
    getBackend: () => h.backend,
    tensor4d: () => makeTensor([]),
    loadGraphModel: async (url: string) => {
      h.modelLoads++
      h.modelUrls.push(url)
      return {
        executeAsync: async () => {
          if (h.failRunOnWebgl && h.backend === 'webgl') throw new Error('webgl cannot run this model')
          return makeTensor(h.scores)
        },
        dispose: () => void h.modelDisposals++,
      }
    },
  }
})

const labelsResponse = (labels: unknown, status = 200) =>
  new Response(JSON.stringify(labels), { status, headers: { 'content-type': 'application/json' } })

function setScores(n: number, topIndex: number, top = 0.9) {
  h.scores = Array.from({ length: n }, (_, i) => (i === topIndex ? top : (1 - top) / (n - 1)))
}

beforeEach(() => {
  Object.assign(h, {
    created: 0,
    disposed: 0,
    webglAvailable: true,
    failRunOnWebgl: false,
    backend: 'none',
    modelLoads: 0,
    modelDisposals: 0,
    modelUrls: [],
  })
  setScores(15, 3)
  vi.stubGlobal('fetch', async () => labelsResponse([...CLASS_LABELS]))
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('TfjsPredictor', () => {
  it('loads a graph model from the BASE_URL and returns the top-1 label with its confidence', async () => {
    vi.stubEnv('BASE_URL', '/app/')
    const fetched: string[] = []
    vi.stubGlobal('fetch', async (url: string) => {
      fetched.push(url)
      return labelsResponse([...CLASS_LABELS])
    })
    const p = new TfjsPredictor()
    expect(p.kind).toBe('tfjs')
    await p.load()
    expect(h.modelUrls).toEqual(['/app/model/model.json'])
    expect(fetched).toEqual(['/app/model/labels.json'])
    expect(h.backend).toBe('webgl')
    const r = await p.predict(new Float32Array(INPUT_LENGTH))
    // Scores are float32 values, so compare with Math.fround.
    expect(r).toEqual({ label: CLASS_LABELS[3], confidence: Math.fround(0.9) })
  })

  it('returns the label at the index of the highest score', async () => {
    const p = new TfjsPredictor()
    await p.load()
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 14 }), async (i) => {
        setScores(15, i, 0.8)
        const r = await p.predict(new Float32Array(INPUT_LENGTH))
        expect(r.label).toBe(CLASS_LABELS[i])
        expect(r.confidence).toBe(Math.fround(0.8))
      }),
    )
  })

  it('disposes every tensor it creates', async () => {
    const p = new TfjsPredictor()
    await p.load()
    await p.predict(new Float32Array(INPUT_LENGTH))
    await p.predict(new Float32Array(INPUT_LENGTH))
    // Three model runs (warm-up and two predictions), each with one input and one output tensor.
    expect(h.created).toBe(6)
    expect(h.disposed).toBe(h.created)
  })

  it('refuses to load when the label count differs from the model output length', async () => {
    setScores(14, 0)
    const p = new TfjsPredictor()
    await expect(p.load()).rejects.toBeInstanceOf(LabelMismatchError)
    await expect(p.predict(new Float32Array(INPUT_LENGTH))).rejects.toBeInstanceOf(ModelLoadError)
  })

  it('fails with ModelLoadError when labels.json is missing or malformed', async () => {
    vi.stubGlobal('fetch', async () => labelsResponse({}, 404))
    await expect(new TfjsPredictor().load()).rejects.toBeInstanceOf(ModelLoadError)
    vi.stubGlobal('fetch', async () => labelsResponse({ not: 'a list' }))
    await expect(new TfjsPredictor().load()).rejects.toBeInstanceOf(ModelLoadError)
  })

  it('uses the CPU backend when WebGL is not available', async () => {
    h.webglAvailable = false
    const p = new TfjsPredictor()
    await p.load()
    expect(h.backend).toBe('cpu')
    expect((await p.predict(new Float32Array(INPUT_LENGTH))).label).toBe(CLASS_LABELS[3])
  })

  it('reloads the model on the CPU backend when WebGL cannot run it', async () => {
    h.failRunOnWebgl = true
    const p = new TfjsPredictor()
    await p.load()
    expect(h.backend).toBe('cpu')
    expect(h.modelLoads).toBe(2)
    expect(h.modelDisposals).toBe(1)
    expect((await p.predict(new Float32Array(INPUT_LENGTH))).label).toBe(CLASS_LABELS[3])
  })

  it('rejects predict() before load() and input of the wrong length', async () => {
    const p = new TfjsPredictor()
    await expect(p.predict(new Float32Array(INPUT_LENGTH))).rejects.toBeInstanceOf(ModelLoadError)
    await p.load()
    await expect(p.predict(new Float32Array(10))).rejects.toBeInstanceOf(RangeError)
  })

  it('loads only once when load() is called twice, and can retry after a failure', async () => {
    const p = new TfjsPredictor()
    await Promise.all([p.load(), p.load()])
    expect(h.modelLoads).toBe(1)

    vi.stubGlobal('fetch', async () => labelsResponse({}, 500))
    const failing = new TfjsPredictor()
    await expect(failing.load()).rejects.toBeInstanceOf(ModelLoadError)
    vi.stubGlobal('fetch', async () => labelsResponse([...CLASS_LABELS]))
    await expect(failing.load()).resolves.toBeUndefined()
  })
})
