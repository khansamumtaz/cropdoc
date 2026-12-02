import { assetUrl } from '../core/assetUrl'

/** Family name used in the CSS font stack (see --font-urdu in index.css). */
export const URDU_FONT_FAMILY = 'Noto Naskh Arabic'

/** Path of the bundled font inside public/, relative to BASE_URL. */
export const URDU_FONT_PATH = 'fonts/NotoNaskhArabic-subset.woff2'

/**
 * The @font-face rule for the bundled Naskh font. `url` must already include the base path.
 * The file is a variable font, so one rule covers regular and bold.
 */
export function urduFontFaceCss(url: string): string {
  return [
    '@font-face {',
    `  font-family: '${URDU_FONT_FAMILY}';`,
    `  src: url('${url}') format('woff2');`,
    '  font-weight: 400 700;',
    '  font-style: normal;',
    '  font-display: swap;',
    '}',
  ].join('\n')
}

let installed = false

/**
 * Add the @font-face rule once. The URL comes from BASE_URL, so it works under any deploy path.
 * The browser downloads the font file only when Urdu text is shown.
 */
export function installUrduFont(): void {
  if (installed || typeof document === 'undefined') return
  installed = true
  const style = document.createElement('style')
  style.dataset.font = 'urdu'
  style.textContent = urduFontFaceCss(assetUrl(URDU_FONT_PATH))
  document.head.appendChild(style)
}
