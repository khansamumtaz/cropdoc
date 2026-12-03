import fc from 'fast-check'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LANGS, type Lang } from '../../core/lang'
import { MOODS, type Mood } from '../../core/leafyMood'
import { I18nProvider } from '../../i18n/I18nProvider'
import { LEAFY_TITLE_KEYS } from '../../i18n/leafyTitles'
import { STRINGS } from '../../i18n/strings'
import { DoctorBlight } from './DoctorBlight'
import { Leafy } from './Leafy'
import { Mist } from './Mist'
import { WaxSeal } from './WaxSeal'
import { Sparkles } from './Sparkles'

const mood = fc.constantFrom(...MOODS)
const lang = fc.constantFrom(...LANGS)

function html(element: ReactElement, language: Lang = 'en'): string {
  return renderToStaticMarkup(<I18nProvider initialLang={language}>{element}</I18nProvider>)
}

/** The markup with the generated ids removed, so two renders of the same art compare equal. */
const withoutIds = (markup: string) => markup.replace(/leafy-(title|body)-[A-Za-z0-9_-]+/g, 'leafy-$1-ID')

describe('Leafy', () => {
  it('is one inline SVG, with no image requests', () => {
    fc.assert(
      fc.property(mood, lang, (m, l) => {
        const markup = html(<Leafy mood={m} />, l)
        expect(markup.match(/<svg/g)).toHaveLength(1)
        expect(markup).not.toMatch(/<img|<image|href=|xlink:href|url\((?!#)/)
        expect(markup).toContain('viewBox=')
      }),
    )
  })

  it('has an accessible title in the current language for every mood', () => {
    fc.assert(
      fc.property(mood, lang, (m, l) => {
        const markup = html(<Leafy mood={m} />, l)
        const title = STRINGS[l][LEAFY_TITLE_KEYS[m]]
        expect(markup).toContain('role="img"')
        expect(markup).toMatch(new RegExp(`<title id="(leafy-title-[A-Za-z0-9_-]+)">${title}</title>`))
        const id = /<title id="([^"]+)"/.exec(markup)![1]
        expect(markup).toContain(`aria-labelledby="${id}"`)
      }),
    )
  })

  it('can be hidden from screen readers where the screen already says it in text', () => {
    fc.assert(
      fc.property(mood, lang, (m, l) => {
        const markup = html(<Leafy mood={m} decorative />, l)
        expect(markup).toContain('aria-hidden="true"')
        expect(markup).not.toContain('<title')
        expect(markup).not.toContain('role="img"')
      }),
    )
  })

  it('draws each of the five moods differently, and the same mood the same way each time', () => {
    const drawings = MOODS.map((m) => withoutIds(html(<Leafy mood={m} />)))
    expect(new Set(drawings).size).toBe(MOODS.length)
    for (const m of MOODS) {
      expect(withoutIds(html(<Leafy mood={m} />))).toBe(withoutIds(html(<Leafy mood={m} />)))
    }
  })

  it('uses the mood in its class name, so the theme can style each mood', () => {
    for (const m of MOODS) expect(html(<Leafy mood={m} className="extra" />)).toContain(`class="leafy leafy--${m} extra"`)
  })

  it('is never scary: no red, no sharp teeth, and a soft rounded body in every mood', () => {
    for (const m of MOODS) {
      const markup = html(<Leafy mood={m} />)
      for (const hex of new Set(markup.match(/#[0-9a-f]{6}/gi) ?? [])) {
        const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
        expect(r > g + 60 && r > b + 60, `${m} uses a reddish colour ${hex}`).toBe(false)
      }
      expect(markup).not.toContain('#d9534f') // the error red is for UI, never for Leafy
      expect(markup).not.toMatch(/<polygon|<polyline/) // no spiky shapes
      expect(markup).toContain('stroke-linejoin="round"')
    }
  })

  it('shows the lantern only while thinking, and the worried brows only when concerned', () => {
    const lantern = (m: Mood) => html(<Leafy mood={m} />).includes('translate(112 84)')
    const brows = (m: Mood) => html(<Leafy mood={m} />).includes('M37 55 L52 49')
    for (const m of MOODS) {
      expect(lantern(m)).toBe(m === 'thinking')
      expect(brows(m)).toBe(m === 'concerned')
    }
  })

  it('gives two Leafys on one page different ids', () => {
    const markup = html(
      <>
        <Leafy mood="happy" />
        <Leafy mood="happy" />
      </>,
    )
    const ids = [...markup.matchAll(/<title id="([^"]+)"/g)].map((m) => m[1])
    expect(ids).toHaveLength(2)
    expect(new Set(ids).size).toBe(2)
  })
})

describe('DoctorBlight', () => {
  const doctor = (mood?: 'sentencing') => html(<DoctorBlight mood={mood} />)

  it('is one inline SVG with no image requests, and is decoration (hidden from screen readers)', () => {
    const markup = doctor()
    expect(markup.match(/<svg/g)).toHaveLength(1)
    expect(markup).not.toMatch(/<img|<image|href=|xlink:href|url\((?!#)/)
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).not.toContain('<title')
    expect(markup).toContain('class="doctor"')
    expect(markup).toContain('data-mood="sentencing"')
  })

  it('has the layers the CSS uses: cloak, hat, mask with a beak and a leaf, and two lenses with stacked glow layers', () => {
    const markup = doctor()
    for (const name of ['cloak', 'hat', 'mask', 'beak', 'beak-leaf']) expect(markup, name).toContain(`class="${name}"`)
    expect(markup.match(/class="lens lens-(left|right)"/g)).toHaveLength(2)
    expect(markup.match(/class="lens-base"/g)).toHaveLength(2)
    expect(markup.match(/class="glow glow-amber"/g)).toHaveLength(2)
    expect(markup.match(/class="glow glow-red"/g)).toHaveLength(2)
    expect(markup.match(/class="pupil-slit"/g)).toHaveLength(2)
  })

  it('uses red and amber only in the two lenses, and has no SMIL animation or style tag of its own', () => {
    const markup = doctor()
    const reddish = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
      return r > g + 60 && r > b + 60
    }
    const colours = [...new Set(markup.match(/#[0-9a-f]{6}/gi) ?? [])]
    for (const hex of colours.filter(reddish)) {
      expect(['#ff6b5e', '#e8a33d'], hex).toContain(hex.toLowerCase())
      // Every use of that colour is a glow circle.
      for (const use of markup.match(new RegExp(`<[^>]*fill="${hex}"[^>]*>`, 'gi')) ?? []) expect(use, hex).toContain('class="glow glow-')
    }
    expect(markup).not.toMatch(/<animate|<animateTransform|<set |<style|<script/)
  })

  it('draws plants and a mask only: a soft rounded shape, no sharp polygons', () => {
    const markup = doctor()
    expect(markup).not.toMatch(/<polygon|<polyline/)
    expect(markup).toContain('stroke-linejoin="round"')
  })
})

describe('WaxSeal', () => {
  it('shows the word and an icon, and keeps the shake wrapper, the seal and the word as separate elements', () => {
    fc.assert(
      fc.property(lang, (l) => {
        const word = STRINGS[l].executionSealText
        const markup = html(<WaxSeal text={word} />, l)
        expect(markup).toMatch(
          new RegExp(`^<div class="seal-slot"><div class="seal seal--incurable"><svg class="seal__icon"[^>]*aria-hidden="true"[^>]*>.*</svg><span class="seal__text">${word}</span></div></div>$`),
        )
      }),
    )
  })

  it('is not hidden from screen readers, so the word is read out', () => {
    const markup = html(<WaxSeal text="INCURABLE" />)
    expect(markup.replace(/<svg.*?<\/svg>/g, '')).not.toContain('aria-hidden')
    expect(markup).toContain('>INCURABLE<')
  })
})

describe('Mist', () => {
  it('is hidden from screen readers and has three layers in each density', () => {
    for (const density of ['light', 'thick'] as const) {
      const markup = html(<Mist density={density} />)
      expect(markup).toContain(`class="mist mist--${density}"`)
      expect(markup).toContain('aria-hidden="true"')
      expect(markup.match(/mist__layer /g)).toHaveLength(3)
    }
    expect(html(<Mist />)).toContain('mist--light')
  })

  it('carries no text, so it cannot be the only way a state is shown', () => {
    expect(html(<Mist density="thick" />).replace(/<[^>]*>/g, '').trim()).toBe('')
  })
})

describe('Sparkles', () => {
  it('has five sparkles, hidden from screen readers, with no text', () => {
    const markup = html(<Sparkles />)
    expect(markup).toContain('aria-hidden="true"')
    expect(markup.match(/class="sparkle sparkle--\d"/g)).toHaveLength(5)
    expect(markup.replace(/<[^>]*>/g, '').trim()).toBe('')
  })
})
