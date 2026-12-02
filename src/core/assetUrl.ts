/**
 * Join a base URL and a relative path with exactly one "/" between them.
 * A leading "/" on the path is ignored, so the base always decides where files live.
 */
export function joinBase(base: string, path: string): string {
  const b = base.endsWith('/') ? base : `${base}/`
  return b + path.replace(/^\/+/, '')
}

/**
 * URL for a file in public/ (model, labels, fonts, ...), for example `assetUrl('model/model.json')`.
 * Always built from `import.meta.env.BASE_URL`, so the app works under any deploy path.
 */
export function assetUrl(path: string): string {
  return joinBase(import.meta.env.BASE_URL, path)
}
