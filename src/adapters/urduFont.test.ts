/// <reference types="node" />
import { existsSync, readFileSync } from 'node:fs'
import fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { joinBase } from '../core/assetUrl'
import { URDU_FONT_FAMILY, URDU_FONT_PATH, urduFontFaceCss } from './urduFont'

const fontFile = new URL(`../../public/${URDU_FONT_PATH}`, import.meta.url)

describe('urduFontFaceCss', () => {
  it('points at the given URL, as woff2, with a weight range and font-display swap', () => {
    fc.assert(
      fc.property(fc.stringMatching(/^\/[a-z0-9/._-]{1,30}$/), (base) => {
        const url = joinBase(base.endsWith('/') ? base : `${base}/`, URDU_FONT_PATH)
        const css = urduFontFaceCss(url)
        expect(css).toContain(`url('${url}')`)
        expect(css).toContain("format('woff2')")
        expect(css).toContain(`font-family: '${URDU_FONT_FAMILY}'`)
        expect(css).toContain('font-weight: 400 700')
        expect(css).toContain('font-display: swap')
      }),
    )
  })

  it('uses a Naskh font, not Nastaliq', () => {
    expect(URDU_FONT_FAMILY).toBe('Noto Naskh Arabic')
    expect(URDU_FONT_PATH).not.toMatch(/nastaliq/i)
  })
})

describe('bundled font file', () => {
  it('exists in public/fonts, is a small woff2 file, and ships with its license', () => {
    expect(existsSync(fontFile)).toBe(true)
    const bytes = readFileSync(fontFile)
    expect(bytes.subarray(0, 4).toString('latin1')).toBe('wOF2')
    expect(bytes.length).toBeLessThan(100 * 1024)
    expect(existsSync(new URL('../../public/fonts/OFL.txt', import.meta.url))).toBe(true)
  })
})
