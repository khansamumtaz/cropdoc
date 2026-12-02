export interface ModelResponseInfo {
  /** HTTP status code. */
  status: number
  /** Value of the Content-Type header, or null if absent. */
  contentType: string | null
  /** Response body as text. Only needed for 2xx responses. */
  body: string
}

/**
 * - `present`: model.json is there. Use the real model.
 * - `missing`: model.json is not there. Use the mock (demo mode).
 * - `error`: something is wrong with a model.json that should exist. Show an error, never the mock.
 */
export type ModelFileState = 'present' | 'missing' | 'error'

const JSON_TYPE = /^\s*[\w.-]+\/([\w.-]*\+)?json\s*(;|$)/i

function isJsonObject(text: string): boolean {
  try {
    const value: unknown = JSON.parse(text)
    return typeof value === 'object' && value !== null && !Array.isArray(value)
  } catch {
    return false
  }
}

/**
 * Decide what a request for model.json means.
 * The Vite dev server (and many hosts) answer a missing file with index.html and status 200,
 * so a 200 alone is not enough. The real file needs a JSON content type and a body that parses
 * as a JSON object. Never throws.
 */
export function classifyModelResponse(info: ModelResponseInfo): ModelFileState {
  const { status, contentType, body } = info
  if (status === 404 || status === 410) return 'missing'
  if (status < 200 || status >= 300) return 'error'
  if (contentType === null || !JSON_TYPE.test(contentType)) return 'missing'
  return isJsonObject(body) ? 'present' : 'error'
}
