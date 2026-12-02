import { assetUrl } from '../core/assetUrl'
import { classifyModelResponse } from '../core/modelCheck'
import type { Predictor } from '../core/types'
import { MockPredictor } from './mockPredictor'
import { ModelLoadError, TfjsPredictor } from './tfjsPredictor'

/**
 * Pick the predictor. The mock is used only when model.json is missing.
 * A present but broken model.json, a server error, or no network is an error
 * (ModelLoadError), never a silent fall back to the mock.
 * The predictor is returned but not loaded: call `load()` on it next.
 */
export async function createPredictor(): Promise<Predictor> {
  let status: number
  let contentType: string | null
  let body = ''
  try {
    const response = await fetch(assetUrl('model/model.json'))
    status = response.status
    contentType = response.headers.get('content-type')
    if (response.ok) body = await response.text()
  } catch (cause) {
    throw new ModelLoadError('The model file could not be reached. Check the connection and try again.', { cause })
  }

  switch (classifyModelResponse({ status, contentType, body })) {
    case 'present':
      return new TfjsPredictor()
    case 'missing':
      return new MockPredictor()
    case 'error':
      throw new ModelLoadError(`model.json is broken or could not be read (HTTP ${status}).`)
  }
}
