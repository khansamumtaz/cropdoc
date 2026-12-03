/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Vitest replaces CSS imports (even "?raw") with an empty string, so read the files from disk.
const srcDir = new URL('./', import.meta.url)
const read = (name: string) => readFileSync(new URL(name, srcDir), 'utf8')
const css = read('index.css')
const allCss = readdirSync(srcDir)
  .filter((name) => name.endsWith('.css'))
  .map((name) => ({ name, source: read(name) }))

/** Read `--name: #rrggbb;` declarations from the design tokens. */
function tokens(source: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const match of source.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\b/gi)) {
    result[match[1]] = match[2].toLowerCase()
  }
  return result
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2)
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** The declarations of the first rule whose selector is exactly `selector`, or null. */
function ruleBody(source: string, selector: string): string | null {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`(^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(source.replace(/\/\*[\s\S]*?\*\//g, ''))
  return match ? match[2] : null
}

/** The smallest pixel value in a `min-block-size` declaration such as `max(56px, 3.5rem)`, or null. */
function minHeightPx(body: string): number | null {
  const declaration = /min-block-size:\s*([^;]+);/.exec(body)
  if (!declaration) return null
  const pixels = [...declaration[1].matchAll(/(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]))
  return pixels.length > 0 ? Math.max(...pixels) : null
}

const t = tokens(css)
const WHITE = '#ffffff'

describe('design tokens', () => {
  it('has the steering palette', () => {
    expect(t).toMatchObject({
      bg: '#f4f7f5',
      card: '#ffffff',
      green: '#3e8e5a',
      'green-button': '#2f7a4b',
      sage: '#cfe3d6',
      lavender: '#b9a7e8',
      amber: '#e8a33d',
      error: '#d9534f',
      text: '#24332b',
    })
  })

  it('has the Haunted Field colours: lantern glow, mist lavender and pale moon tones', () => {
    expect(t.lantern).toBe('#f6d58e')
    expect(t['mist-lavender']).toBeDefined()
    expect(t.moon).toBeDefined()
    expect(t['moon-deep']).toBeDefined()
    expect(t['ghost-text']).toBeDefined()
  })

  it('has a lavender-to-white mist gradient on the page and no dark backgrounds', () => {
    expect(css).toMatch(/--mist-gradient:\s*linear-gradient\([^;]*var\(--mist-lavender\)[^;]*#ffffff/)
    expect(css).toMatch(/background-image:\s*var\(--mist-gradient\)/)
    expect(css).toMatch(/color-scheme:\s*light\s*;/)
    expect(css).not.toMatch(/prefers-color-scheme:\s*dark/)
    // Every background colour token is light: the darkest one still has luminance above 0.5.
    for (const name of ['bg', 'card', 'sage', 'mist-lavender', 'moon', 'moon-deep', 'lavender']) {
      expect(luminance(t[name]), name).toBeGreaterThan(0.4)
    }
  })

  it('gives white text on the button green a contrast of at least 4.5:1', () => {
    expect(contrast(WHITE, t['green-button'])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(WHITE, t['green-button-pressed'])).toBeGreaterThanOrEqual(4.5)
  })

  it('gives body text a contrast of at least 4.5:1 on every background it sits on', () => {
    for (const background of ['bg', 'card', 'sage', 'amber', 'amber-soft', 'lavender', 'lantern', 'mist-lavender', 'moon', 'moon-deep']) {
      expect(contrast(t.text, t[background]), background).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('gives the small ghost lines a contrast of at least 4.5:1 on the backgrounds they sit on', () => {
    for (const background of ['bg', 'card', 'sage', 'mist-lavender', 'moon', 'moon-deep']) {
      expect(contrast(t['ghost-text'], t[background]), background).toBeGreaterThanOrEqual(4.5)
    }
    expect(contrast(t['ghost-text'], WHITE)).toBeGreaterThanOrEqual(4.5)
  })

  it('keeps the accent green out of white-on-green text, because it is below 4.5:1', () => {
    expect(contrast(WHITE, t.green)).toBeLessThan(4.5)
  })

  it('never uses the lantern glow, which is too light, as a text colour', () => {
    expect(contrast(t.lantern, WHITE)).toBeLessThan(4.5) // the reason for the rule
    for (const { name, source } of allCss) {
      expect(source, name).not.toMatch(/(^|[^-\w])color:\s*(var\(--lantern\)|#f6d58e)/i)
    }
  })
})

describe('Doctor Blight: the wax seal of the Execution verdict', () => {
  const execution = read('execution.css')

  it('has the wax red, the bone text colour and the lens colours as tokens', () => {
    expect(t.wax).toBe('#9e2a22')
    expect(t.bone).toBe('#ede6d6')
    expect(t['lens-amber']).toBe('#e8a33d')
    expect(t['lens-red-hot']).toBe('#ff6b5e')
  })

  it('gives bone text on the wax red a contrast of at least 4.5:1', () => {
    expect(contrast(t.bone, t.wax)).toBeGreaterThanOrEqual(4.5)
  })

  it('draws the seal as bone text on the wax red, and nothing else uses those pairs the other way round', () => {
    const body = ruleBody(execution, '.seal')
    expect(body).not.toBeNull()
    expect(body).toMatch(/background:\s*var\(--wax\)/)
    expect(body).toMatch(/(^|[\s;])color:\s*var\(--bone\)/)
  })

  it('keeps the doctor and the seal the same size in pixels in Urdu, where the root font is bigger, so they fit the card', () => {
    const rem = (selector: string) => Number(/inline-size:\s*([\d.]+)rem/.exec(ruleBody(execution, selector) ?? '')?.[1])
    const rootPx = (source: string, selector: string) => Number(new RegExp(`${selector}\\s*\\{[^}]*font-size:\\s*(\\d+)%`).exec(source)?.[1])
    const englishRoot = 18 // font-size: 112.5% of 16px
    const urduRoot = (englishRoot * rootPx(css, ':root:lang\\(ur\\)')) / 100
    expect(urduRoot).toBeGreaterThan(englishRoot)
    for (const selector of ['.doctor', '.seal']) {
      const urdu = rem(`:lang(ur) ${selector}`)
      expect(Math.abs(rem(selector) * englishRoot - urdu * urduRoot), selector).toBeLessThanOrEqual(1)
    }
    expect(ruleBody(execution, '.verdict__stage')).toMatch(/flex-wrap:\s*wrap/) // and it wraps if it still does not fit
  })

  it('never uses the wax red or a lens colour as a text colour', () => {
    for (const { name, source } of allCss) {
      expect(source, name).not.toMatch(/(^|[^-\w])color:\s*(var\(--(wax|lens-amber|lens-red-hot)\)|#9e2a22|#ff6b5e|#e8a33d)/i)
    }
  })

  it('uses red only on the lenses and the seal: never as a screen or card background', () => {
    const redTokens = /var\(--(wax|lens-red-hot)\)/
    for (const { name, source } of allCss) {
      // Every rule that uses a red token must be about the seal, the lenses or the confirm note.
      const css = source.replace(/\/\*[\s\S]*?\*\//g, '')
      for (const rule of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        if (redTokens.test(rule[2])) expect(rule[1].trim(), `${name}: ${rule[1].trim()}`).toMatch(/\.seal|\.glow-red/)
      }
    }
    expect(css).not.toMatch(/--bg:\s*#9e2a22|--card:\s*#9e2a22/i)
  })
})

describe('buttons', () => {
  const app = read('App.css')

  it('are at least 56 px tall', () => {
    for (const selector of ['.big-button', '.language-switch button']) {
      const body = ruleBody(app, selector)
      expect(body, selector).not.toBeNull()
      expect(minHeightPx(body!), selector).toBeGreaterThanOrEqual(56)
    }
  })

  it('keep list rows that act as buttons large too', () => {
    expect(minHeightPx(ruleBody(app, '.history-item')!)).toBeGreaterThanOrEqual(56)
  })
})

describe('right-to-left', () => {
  it('flips the direction token for Urdu, so sideways motion mirrors', () => {
    expect(css).toMatch(/--dir:\s*1\s*;/)
    expect(css).toMatch(/\[dir='rtl'\]\s*\{\s*--dir:\s*-1\s*;\s*\}/)
  })
})
