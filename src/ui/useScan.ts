import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { createPredictor } from '../adapters/createPredictor'
import { loadScanImage } from '../adapters/imageLoader'
import { MockPredictor, parseMockScenario } from '../adapters/mockPredictor'
import { decide } from '../core/confidence'
import { classifyScanError } from '../core/scanError'
import { INITIAL_SCREEN, nextScreen } from '../core/screenFlow'
import type { Predictor } from '../core/types'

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

/** Wait until the browser has painted, so the Loading screen shows before heavy work starts. */
function nextPaint(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
}

/** Runs a scan and owns the screen state machine (see core/screenFlow.ts). */
export function useScan() {
  const [screen, dispatch] = useReducer(nextScreen, INITIAL_SCREEN)
  const [predictorKind, setPredictorKind] = useState<Predictor['kind'] | null>(null)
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
      dispatch({ type: 'photoChosen' })
      try {
        await nextPaint()
        const [predictor, image] = await Promise.all([ensurePredictor(), loadScanImage(file)])
        const prediction = await predictor.predict(image.pixels)
        dispatch({ type: 'scanDone', decision: decide(prediction) })
      } catch (error) {
        console.error('Scan failed', error)
        dispatch({ type: 'scanFailed', kind: classifyScanError(error) })
      } finally {
        busyRef.current = false
      }
    },
    [ensurePredictor],
  )

  const backToHome = useCallback(() => dispatch({ type: 'backToHome' }), [])

  return { screen, predictorKind, startScan, backToHome }
}
