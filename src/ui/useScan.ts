import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { createPredictor } from '../adapters/createPredictor'
import { loadScanImage } from '../adapters/imageLoader'
import { MockPredictor, parseMockScenario } from '../adapters/mockPredictor'
import { decide } from '../core/confidence'
import { createEntry } from '../core/history'
import { classifyScanError } from '../core/scanError'
import { INITIAL_SCREEN, nextScreen } from '../core/screenFlow'
import type { HistoryEntry, Predictor } from '../core/types'

/**
 * Pick and load the predictor. The mock is used only when model.json is missing.
 * In demo mode, `?mock=disease|healthy|low` in the page URL forces one scenario for manual testing.
 */
async function startPredictor(): Promise<Predictor> {
  const predictor = await createPredictor()
  if (predictor instanceof MockPredictor) {
    predictor.setScenario(parseMockScenario(window.location.search))
  }
  await predictor.load()
  return predictor
}

/** A local blob URL for showing the photo while it is checked, or null if the browser cannot make one. */
function createPreviewUrl(file: Blob): string | null {
  try {
    return URL.createObjectURL(file)
  } catch {
    return null
  }
}

/** Wait until the browser has painted, so the Loading screen shows before heavy work starts. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
}

interface UseScanOptions {
  /** Called once for every diagnosis or execution verdict (never for a Retake or an error), so it can be saved to the history. */
  onDiagnosis?: (entry: HistoryEntry) => void
}

/** Runs a scan and owns the screen state machine (see core/screenFlow.ts). */
export function useScan({ onDiagnosis }: UseScanOptions = {}) {
  const [screen, dispatch] = useReducer(nextScreen, INITIAL_SCREEN)
  const [predictorKind, setPredictorKind] = useState<Predictor['kind'] | null>(null)
  // A local preview of the photo for the Loading screen. It never leaves the device.
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const predictorRef = useRef<Promise<Predictor> | null>(null)
  const busyRef = useRef(false)

  // One predictor per page. A failed start is forgotten, so the next scan tries again.
  const ensurePredictor = useCallback((): Promise<Predictor> => {
    if (predictorRef.current === null) {
      const promise = startPredictor()
      predictorRef.current = promise
      promise.then(
        (predictor) => setPredictorKind(predictor.kind),
        () => {
          if (predictorRef.current === promise) predictorRef.current = null
        },
      )
    }
    return predictorRef.current
  }, [])

  // Start loading the model as soon as the app opens, so it is ready by the first scan.
  useEffect(() => {
    ensurePredictor().catch(() => {
      // The error is shown when the user starts a scan.
    })
  }, [ensurePredictor])

  const startScan = useCallback(
    async (file: File) => {
      if (busyRef.current) return
      busyRef.current = true
      const preview = createPreviewUrl(file)
      setPreviewUrl(preview)
      dispatch({ type: 'photoChosen' })
      try {
        await nextPaint()
        const [predictor, image] = await Promise.all([ensurePredictor(), loadScanImage(file)])
        const prediction = await predictor.predict(image.pixels)
        const decision = decide(prediction)
        // A diagnosis and an execution verdict are both saved. A retake is never saved.
        if (decision.kind !== 'retake') {
          onDiagnosis?.(createEntry(decision.prediction, image.thumb, Date.now(), Math.random().toString(36).slice(2, 8)))
        }
        dispatch({ type: 'scanDone', decision })
      } catch (error) {
        console.error('Scan failed', error)
        dispatch({ type: 'scanFailed', kind: classifyScanError(error) })
      } finally {
        if (preview !== null) URL.revokeObjectURL(preview)
        setPreviewUrl(null)
        busyRef.current = false
      }
    },
    [ensurePredictor, onDiagnosis],
  )

  const backToHome = useCallback(() => dispatch({ type: 'backToHome' }), [])
  const openHistory = useCallback(() => dispatch({ type: 'openHistory' }), [])
  const openEntry = useCallback((entry: HistoryEntry) => dispatch({ type: 'openEntry', entry }), [])
  const closeEntry = useCallback(() => dispatch({ type: 'closeEntry' }), [])

  return { screen, predictorKind, previewUrl, startScan, backToHome, openHistory, openEntry, closeEntry }
}
