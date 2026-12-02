/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Vitest replaces CSS imports (even "?raw") with an empty string, so read the file from disk.
const css = readFileSync(new URL('./index.css', import.meta.url), 'utf8')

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

  it('gives white text on the button green a contrast of at least 4.5:1', () => {
    expect(contrast(WHITE, t['green-button'])).toBeGreaterThanOrEqual(4.5)
    expect(contrast(WHITE, t['green-button-pressed'])).toBeGreaterThanOrEqual(4.5)
  })

  it('gives body text a contrast of at least 4.5:1 on every background it sits on', () => {
    for (const background of ['bg', 'card', 'sage', 'amber', 'amber-soft', 'lavender']) {
      expect(contrast(t.text, t[background]), background).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('keeps the accent green out of white-on-green text, because it is below 4.5:1', () => {
    expect(contrast(WHITE, t.green)).toBeLessThan(4.5)
  })
})
