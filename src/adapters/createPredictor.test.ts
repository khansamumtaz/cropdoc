import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPredictor } from './createPredictor'
import { MockPredictor } from './mockPredictor'
import { ModelLoadError, TfjsPredictor } from './tfjsPredictor'

const HTML = '<!doctype html><html><body><div id="root"></div></body></html>'

function respond(body: string, status: number, contentType: string | null) {
  const headers = contentType === null ? undefined : { 'content-type': contentType }
  vi.stubGlobal('fetch', async () => new Response(body, { status, headers }))
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('createPredictor', () => {
  it('asks for model.json under the BASE_URL', async () => {
    vi.stubEnv('BASE_URL', '/app/')
    const urls: string[] = []
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url)
      return new Response('', { status: 404 })
    })
    await createPredictor()
    expect(urls).toEqual(['/app/model/model.json'])
  })

  it('returns the real predictor when model.json is valid JSON', async () => {
    respond('{"modelTopology":{}}', 200, 'application/json')
    const p = await createPredictor()
    expect(p).toBeInstanceOf(TfjsPredictor)
    expect(p.kind).toBe('tfjs')
  })

  it('returns the mock when model.json is missing (404)', async () => {
    respond('Not found', 404, 'text/plain')
    const p = await createPredictor()
    expect(p).toBeInstanceOf(MockPredictor)
  })

  it('returns the mock when the server answers 200 with index.html (Vite dev fallback)', async () => {
    respond(HTML, 200, 'text/html')
    expect(await createPredictor()).toBeInstanceOf(MockPredictor)
    respond(HTML, 200, null)
    expect(await createPredictor()).toBeInstanceOf(MockPredictor)
  })

  it('does not fall back to the mock for a broken model.json', async () => {
    respond('{"modelTopology":', 200, 'application/json')
    await expect(createPredictor()).rejects.toBeInstanceOf(ModelLoadError)
  })

  it('does not fall back to the mock for a server error', async () => {
    respond('oops', 500, 'text/plain')
    await expect(createPredictor()).rejects.toBeInstanceOf(ModelLoadError)
  })

  it('does not fall back to the mock when the network is down', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch')
    })
    await expect(createPredictor()).rejects.toBeInstanceOf(ModelLoadError)
  })
})
