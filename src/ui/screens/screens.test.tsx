import fc from 'fast-check'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { formatDate } from '../../core/format'
import { LANGS, type Lang } from '../../core/lang'
import { parseLabel } from '../../core/labels'
import { SCAN_ERROR_KINDS } from '../../core/scanError'
import type { HistoryEntry } from '../../core/types'
import { CLASS_LABELS } from '../../data/classes'
import { treatments } from '../../data/treatmentsData'
import { I18nProvider } from '../../i18n/I18nProvider'
import { LABEL_NAMES } from '../../i18n/labelNames'
import { STRINGS } from '../../i18n/strings'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { DiagnosisScreen } from './DiagnosisScreen'
import { ErrorScreen } from './ErrorScreen'
import { HistoryScreen } from './HistoryScreen'
import { HomeScreen } from './HomeScreen'
import { LoadingScreen } from './LoadingScreen'
import { RetakeScreen } from './RetakeScreen'

const noop = () => {}
const lang = fc.constantFrom(...LANGS)
const anyLabel = fc.constantFrom(...CLASS_LABELS)
const confidence = fc.double({ min: 0.7, max: 1, noNaN: true })

/** Rendered HTML of a screen in one language. */
function html(element: ReactElement, language: Lang): string {
  return renderToStaticMarkup(<I18nProvider initialLang={language}>{element}</I18nProvider>)
}

/** Visible text of a rendered screen: tags removed, common entities decoded. */
function text(element: ReactElement, language: Lang): string {
  return html(element, language)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

const diagnosis = (label: string, c: number, extra: { saved?: { at: number; thumb: string } } = {}) => (
  <DiagnosisScreen prediction={{ label, confidence: c }} demoMode={false} action={{ label: 'ACTION', onClick: noop }} {...extra} />
)

describe.each(LANGS)('HomeScreen (%s)', (language) => {
  const t = STRINGS[language]

  it('shows the title, a camera button, a gallery button and the history link', () => {
    const markup = html(<HomeScreen demoMode={false} onPhoto={noop} onOpenHistory={noop} />, language)
    const visible = text(<HomeScreen demoMode={false} onPhoto={noop} onOpenHistory={noop} />, language)
    expect(visible).toContain(t.homeTitle)
    expect(visible).toContain(t.takePhoto)
    expect(visible).toContain(t.uploadGallery)
    expect(visible).toContain(t.historyLink)
    expect(markup).toMatch(/<input[^>]*capture="environment"/)
    expect(markup.match(/<input[^>]*accept="image\/\*"/g)).toHaveLength(2)
  })

  it('shows the demo note only in demo mode', () => {
    expect(text(<HomeScreen demoMode onPhoto={noop} onOpenHistory={noop} />, language)).toContain(t.demoModeTitle)
    expect(text(<HomeScreen demoMode={false} onPhoto={noop} onOpenHistory={noop} />, language)).not.toContain(t.demoModeTitle)
  })
})

describe.each(LANGS)('LoadingScreen (%s)', (language) => {
  it('tells the user to wait', () => {
    expect(text(<LoadingScreen />, language)).toContain(STRINGS[language].loadingTitle)
  })
})

describe.each(LANGS)('RetakeScreen (%s)', (language) => {
  const t = STRINGS[language]
  const visible = text(<RetakeScreen onRetake={noop} />, language)

  it('shows the title, the three tips and the retake button', () => {
    expect(visible).toContain(t.retakeTitle)
    expect(visible).toContain(t.tipLight)
    expect(visible).toContain(t.tipOneLeaf)
    expect(visible).toContain(t.tipFillFrame)
    expect(visible).toContain(t.retakeButton)
  })

  it('shows no crop, disease, confidence or treatment, in either language', () => {
    for (const names of LANGS.flatMap((l) => Object.values(LABEL_NAMES[l]))) {
      expect(visible).not.toContain(names.crop)
      if (names.disease !== t.healthy && names.disease !== STRINGS.en.healthy) expect(visible).not.toContain(names.disease)
    }
    for (const word of [t.treatmentPlan, t.careTips, t.diagnosisTitle, t.factConfidence]) {
      expect(visible).not.toContain(word)
    }
    expect(visible).not.toMatch(/\d+%/)
  })
})

describe('DiagnosisScreen', () => {
  it('shows crop, disease, confidence, severity and the action button, in both languages', () => {
    fc.assert(
      fc.property(lang, anyLabel, confidence, (language, label, c) => {
        const t = STRINGS[language]
        const visible = text(diagnosis(label, c), language)
        const { crop, disease } = LABEL_NAMES[language][label]
        expect(visible).toContain(crop)
        expect(visible).toContain(disease)
        expect(visible).toContain(t.diagnosisTitle)
        expect(visible).toMatch(new RegExp(`${t.factConfidence} \\d{2,3}%`))
        expect(visible).toContain(parseLabel(label)!.isHealthy ? t.healthy : t.severityDisease)
        expect(visible).toContain('ACTION')
        expect(visible).not.toContain(t.demoModeTitle)
      }),
    )
  })

  it('shows Pepper,_bell as "Pepper" or "شملہ مرچ" and never a raw label key', () => {
    expect(text(diagnosis('Pepper,_bell___healthy', 0.9), 'en')).toContain('Pepper')
    expect(text(diagnosis('Pepper,_bell___healthy', 0.9), 'ur')).toContain('شملہ مرچ')
    fc.assert(
      fc.property(lang, anyLabel, (language, label) => {
        const visible = text(diagnosis(label, 0.9), language)
        expect(visible).not.toContain('___')
        expect(visible).not.toContain('Pepper,_bell')
      }),
    )
  })

  it('shows the treatment steps in the chosen language, with the officer line last on disease screens only', () => {
    fc.assert(
      fc.property(lang, anyLabel, (language, label) => {
        const t = STRINGS[language]
        const visible = text(diagnosis(label, 0.85), language)
        const plan = treatments[label][language]
        let last = -1
        for (const step of plan.steps) {
          const at = visible.indexOf(step)
          expect(at, step).toBeGreaterThan(last)
          last = at
        }
        const officerLine = treatments['Tomato___Late_blight'][language].officer!
        if (parseLabel(label)!.isHealthy) {
          expect(visible).toContain(t.careTips)
          expect(visible).not.toContain(officerLine)
        } else {
          expect(visible).toContain(t.treatmentPlan)
          expect(plan.officer).toBe(officerLine)
          expect(visible.indexOf(plan.officer!)).toBeGreaterThan(last)
          // Nothing but the action button comes after the officer line.
          expect(visible.slice(visible.indexOf(plan.officer!) + plan.officer!.length).trim()).toBe('ACTION')
        }
      }),
    )
  })

  it('shows the demo note in demo mode', () => {
    for (const language of LANGS) {
      const visible = text(<DiagnosisScreen prediction={{ label: CLASS_LABELS[0], confidence: 0.9 }} demoMode action={{ label: 'x', onClick: noop }} />, language)
      expect(visible).toContain(STRINGS[language].demoModeTitle)
    }
  })

  it('shows a safe fallback for a label with no treatment, in both languages', () => {
    for (const language of LANGS) {
      const visible = text(diagnosis('Apple___Black_rot', 0.9), language)
      expect(visible).toContain(STRINGS[language].noTreatment)
      expect(visible).toContain('Apple') // an unknown crop keeps the name from the label text
    }
  })

  it('does not crash on a garbage label', () => {
    fc.assert(
      fc.property(lang, fc.string(), (language, label) => {
        expect(() => html(diagnosis(label, 0.9), language)).not.toThrow()
      }),
    )
  })

  it('shows the scan date and the photo for a saved scan, formatted for the language', () => {
    const at = Date.UTC(2026, 10, 30, 8, 15)
    for (const language of LANGS) {
      const markup = html(diagnosis('Potato___Late_blight', 0.9, { saved: { at, thumb: 'data:image/jpeg;base64,AA' } }), language)
      expect(markup).toContain('src="data:image/jpeg;base64,AA"')
      expect(markup).toContain(`alt="${STRINGS[language].historyThumbAlt}"`)
      expect(text(diagnosis('Potato___Late_blight', 0.9, { saved: { at, thumb: 'data:image/jpeg;base64,AA' } }), language)).toContain(formatDate(at, language))
    }
  })
})

describe.each(LANGS)('ErrorScreen (%s)', (language) => {
  const t = STRINGS[language]

  it('gives every error kind a title, a message and a back button, and no diagnosis', () => {
    for (const kind of SCAN_ERROR_KINDS) {
      const visible = text(<ErrorScreen kind={kind} onBack={noop} />, language)
      expect(visible).toContain(t.back)
      expect(visible).not.toContain(t.diagnosisTitle)
      expect(visible).not.toContain(t.factConfidence)
      expect(visible.length).toBeGreaterThan(30)
    }
  })

  it('explains each kind differently', () => {
    const texts = SCAN_ERROR_KINDS.map((kind) => text(<ErrorScreen kind={kind} onBack={noop} />, language))
    expect(new Set(texts).size).toBe(SCAN_ERROR_KINDS.length)
  })
})

describe('HistoryScreen', () => {
  const entry = (n: number, label = CLASS_LABELS[n % CLASS_LABELS.length]): HistoryEntry => ({
    id: `id${n}`,
    label,
    confidence: 0.9,
    thumb: 'data:image/jpeg;base64,AA',
    at: Date.UTC(2026, 10, 1 + (n % 28), 9, 0),
  })

  it('shows a friendly message and no clear button when there are no scans', () => {
    for (const language of LANGS) {
      const t = STRINGS[language]
      const visible = text(<HistoryScreen entries={[]} onOpen={noop} onClear={noop} onBack={noop} />, language)
      expect(visible).toContain(t.historyTitle)
      expect(visible).toContain(t.historyEmpty)
      expect(visible).not.toContain(t.historyClear)
      expect(visible).toContain(t.back)
    }
  })

  it('lists each scan with its crop, result, percentage and date, newest first, in the chosen language', () => {
    for (const language of LANGS) {
      const entries = [entry(3), entry(2), entry(1)]
      const visible = text(<HistoryScreen entries={entries} onOpen={noop} onClear={noop} onBack={noop} />, language)
      let last = -1
      for (const e of entries) {
        const { crop, disease } = LABEL_NAMES[language][e.label as (typeof CLASS_LABELS)[number]]
        const at = visible.indexOf(`${crop}: ${disease}`)
        expect(at, `${language} ${e.id}`).toBeGreaterThan(last)
        last = at
        expect(visible).toContain(formatDate(e.at, language))
      }
      expect(visible).toContain('90%')
      expect(visible).toContain(STRINGS[language].historyClear)
    }
  })

  it('renders one tappable row per scan, up to 20, with a mirrored arrow', () => {
    const entries = Array.from({ length: 20 }, (_, i) => entry(i))
    const markup = html(<HistoryScreen entries={entries} onOpen={noop} onClear={noop} onBack={noop} />, 'ur')
    expect(markup.match(/class="history-item"/g)).toHaveLength(20)
    expect(markup.match(/icon-directional/g)).toHaveLength(20)
    expect(markup.match(/src="data:image\/jpeg;base64,AA"/g)).toHaveLength(20)
  })

  it('starts with the clear button, not the confirmation question', () => {
    const markup = html(<HistoryScreen entries={[entry(1)]} onOpen={noop} onClear={noop} onBack={noop} />, 'en')
    expect(markup).not.toContain('alertdialog')
  })
})

describe.each(LANGS)('LanguageSwitch (%s)', (language) => {
  it('shows both languages in their own script, marks the active one, and is labelled', () => {
    const markup = html(<LanguageSwitch />, language)
    expect(markup).toContain('>English<')
    expect(markup).toContain('>اردو<')
    expect(markup).toContain(`aria-label="${STRINGS[language].languageLabel}"`)
    const pressed = (l: Lang) => new RegExp(`<button[^>]*lang="${l}"[^>]*aria-pressed="true"`).test(markup)
    expect(pressed(language)).toBe(true)
    expect(pressed(language === 'en' ? 'ur' : 'en')).toBe(false)
  })
})
