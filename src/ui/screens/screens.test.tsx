import fc from 'fast-check'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decide } from '../../core/confidence'
import { formatDate } from '../../core/format'
import { LANGS, type Lang } from '../../core/lang'
import { parseLabel } from '../../core/labels'
import { pickMood, type Mood } from '../../core/leafyMood'
import { SCAN_ERROR_KINDS } from '../../core/scanError'
import type { HistoryEntry } from '../../core/types'
import { CLASS_LABELS, INCURABLE_LABELS, isIncurable } from '../../data/classes'
import { treatments } from '../../data/treatmentsData'
import { I18nProvider } from '../../i18n/I18nProvider'
import { LABEL_NAMES } from '../../i18n/labelNames'
import { LEAFY_TITLE_KEYS } from '../../i18n/leafyTitles'
import { STRINGS } from '../../i18n/strings'
import { LanguageSwitch } from '../components/LanguageSwitch'
import { DiagnosisScreen } from './DiagnosisScreen'
import { ErrorScreen } from './ErrorScreen'
import { ExecutionScreen } from './ExecutionScreen'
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

const home = (demoMode = false) => <HomeScreen demoMode={demoMode} mood="happy" onPhoto={noop} onOpenHistory={noop} />
const loading = (previewUrl: string | null) => <LoadingScreen mood="thinking" previewUrl={previewUrl} />
const retake = <RetakeScreen mood="oops" onRetake={noop} />

const diagnosis = (label: string, c: number, extra: { saved?: { at: number; thumb: string }; confirmWithOfficer?: boolean } = {}) => {
  const prediction = { label, confidence: c }
  return (
    <DiagnosisScreen
      prediction={prediction}
      mood={pickMood({ name: 'diagnosis', prediction, confirmWithOfficer: extra.confirmWithOfficer ?? false })}
      demoMode={false}
      action={{ label: 'ACTION', onClick: noop }}
      {...extra}
    />
  )
}

describe.each(LANGS)('HomeScreen (%s)', (language) => {
  const t = STRINGS[language]

  it('shows the title, a camera button, a gallery button and the history link', () => {
    const markup = html(home(), language)
    const visible = text(home(), language)
    expect(visible).toContain(t.homeTitle)
    expect(visible).toContain(t.takePhoto)
    expect(visible).toContain(t.uploadGallery)
    expect(visible).toContain(t.historyLink)
    expect(markup).toMatch(/<input[^>]*capture="environment"/)
    expect(markup.match(/<input[^>]*accept="image\/\*"/g)).toHaveLength(2)
  })

  it('shows the demo note only in demo mode', () => {
    expect(text(home(true), language)).toContain(t.demoModeTitle)
    expect(text(home(false), language)).not.toContain(t.demoModeTitle)
  })

  it('has light drifting mist, a floating happy Leafy and a lantern glow behind the primary button', () => {
    const markup = html(home(), language)
    expect(markup).toContain('class="mist mist--light"')
    expect(markup).toMatch(/class="leafy leafy--happy leafy--hero leafy--float"/)
    expect(markup).toContain(t.leafyHappy)
    // The glow wraps the camera button (the primary one) and nothing else.
    const glow = /<div class="lantern-glow">(.*?)<\/div>/.exec(markup)
    expect(glow).not.toBeNull()
    expect(glow![1]).toContain(t.takePhoto)
    expect(glow![1]).not.toContain(t.uploadGallery)
    expect(markup.match(/lantern-glow/g)).toHaveLength(1)
  })
})

describe.each(LANGS)('LoadingScreen (%s)', (language) => {
  const t = STRINGS[language]

  it('tells the user to wait, in words', () => {
    const visible = text(loading('blob:preview'), language)
    expect(visible).toContain(t.loadingTitle)
    expect(visible).toContain(t.loadingLead)
  })

  it('shows the photo preview with a lantern that sweeps across it', () => {
    const markup = html(loading('blob:local-preview'), language)
    expect(markup).toContain('src="blob:local-preview"')
    expect(markup).toContain(`alt="${t.loadingPreviewAlt}"`)
    const track = /<div class="lantern-track" aria-hidden="true">(.*?)<\/div><\/div>/.exec(markup)
    expect(track).not.toBeNull()
    expect(track![1]).toContain('lantern-sweeper')
    expect(track![1]).toContain('leafy--thinking') // Leafy holds the lantern
    expect(track![1]).toContain('translate(112 84)') // the lantern itself is drawn
  })

  it('hides the sweeping Leafy from screen readers, because the status text already says it', () => {
    const markup = html(loading('blob:x'), language)
    expect(markup).not.toContain(t.leafyThinking)
    expect(markup).toContain('role="status"')
  })

  it('still works when the browser cannot make a preview', () => {
    const markup = html(loading(null), language)
    expect(markup).not.toContain('<img')
    expect(markup).toContain('lantern-sweeper')
    expect(text(loading(null), language)).toContain(t.loadingTitle)
  })
})

describe.each(LANGS)('RetakeScreen (%s)', (language) => {
  const t = STRINGS[language]
  const visible = text(retake, language)

  it('shows the title, "the mist is too thick" as the small second line, the three tips and the retake button', () => {
    expect(visible).toContain(t.retakeTitle)
    expect(visible).toContain(t.tipLight)
    expect(visible).toContain(t.tipOneLeaf)
    expect(visible).toContain(t.tipFillFrame)
    expect(visible).toContain(t.retakeButton)
    // The clear label comes first, the ghost line second.
    expect(visible.indexOf(t.ghostMistThick)).toBeGreaterThan(visible.indexOf(t.retakeTitle))
    expect(html(retake, language)).toContain(`<p class="ghost-line">${t.ghostMistThick}</p>`)
  })

  it('has thick mist and a Leafy who says oops', () => {
    const markup = html(retake, language)
    expect(markup).toContain('class="mist mist--thick"')
    expect(markup).toContain('leafy--oops')
    expect(markup).toContain(t.leafyOops)
  })

  it('shows no crop, disease, confidence or treatment, in either language', () => {
    for (const names of LANGS.flatMap((l) => Object.values(LABEL_NAMES[l]))) {
      expect(visible).not.toContain(names.crop)
      if (names.disease !== t.healthy && names.disease !== STRINGS.en.healthy) expect(visible).not.toContain(names.disease)
    }
    for (const word of [t.treatmentPlan, t.careTips, t.diagnosisTitle, t.factConfidence, t.ghostCurseFound, t.ghostNoCurse, t.ghostLiftCurse, t.executionTitle, t.executionGhost, t.executionSealText, t.quarantineTitle, t.confirmBeforeRemoving]) {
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

  it('shows "Curse detected" or "No curse found" as the small second line under the severity badge', () => {
    fc.assert(
      fc.property(lang, anyLabel, (language, label) => {
        const t = STRINGS[language]
        const healthy = parseLabel(label)!.isHealthy
        const markup = html(diagnosis(label, 0.9), language)
        const line = healthy ? t.ghostNoCurse : t.ghostCurseFound
        const other = healthy ? t.ghostCurseFound : t.ghostNoCurse
        // The badge (clear label, with its icon and text) comes first, then the ghost line right after it.
        const badgeText = healthy ? t.healthy : t.severityDisease
        expect(markup).toMatch(new RegExp(`<div class="severity-badge severity-badge--${healthy ? 'healthy' : 'disease'}">.*?<svg.*?<span>${badgeText}</span></div><p class="ghost-line">${line}</p>`))
        expect(markup).not.toContain(other)
      }),
    )
  })

  it('shows "How to lift the curse" under the treatment heading for diseases only', () => {
    fc.assert(
      fc.property(lang, anyLabel, (language, label) => {
        const t = STRINGS[language]
        const markup = html(diagnosis(label, 0.9), language)
        if (parseLabel(label)!.isHealthy) {
          expect(markup).not.toContain(t.ghostLiftCurse)
        } else {
          expect(markup).toContain(`<h2 class="treatment-list__title">${t.treatmentPlan}</h2><p class="ghost-line ghost-line--tight">${t.ghostLiftCurse}</p>`)
        }
      }),
    )
  })

  it('shows a few gentle sparkles for a healthy plant, and none for a disease', () => {
    fc.assert(
      fc.property(lang, anyLabel, (language, label) => {
        const markup = html(diagnosis(label, 0.9), language)
        const healthy = parseLabel(label)!.isHealthy
        expect(markup.includes('class="sparkles"')).toBe(healthy)
        expect(markup.match(/class="sparkle sparkle--\d"/g)?.length ?? 0).toBe(healthy ? 5 : 0)
      }),
    )
  })

  it('shows the Leafy mood that pickMood chooses, with her title in the current language', () => {
    fc.assert(
      fc.property(lang, anyLabel, (language, label) => {
        const healthy = parseLabel(label)!.isHealthy
        const expected: Mood = healthy ? 'celebrating' : 'concerned'
        const markup = html(diagnosis(label, 0.9), language)
        expect(markup).toContain(`leafy--${expected}`)
        expect(markup).toContain(STRINGS[language][LEAFY_TITLE_KEYS[expected]])
        expect(markup).not.toContain('leafy--happy')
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
      const visible = text(
        <DiagnosisScreen prediction={{ label: CLASS_LABELS[0], confidence: 0.9 }} mood="concerned" demoMode action={{ label: 'x', onClick: noop }} />,
        language,
      )
      expect(visible).toContain(STRINGS[language].demoModeTitle)
    }
  })

  it('shows a safe fallback for a label with no treatment, in both languages', () => {
    for (const language of LANGS) {
      const visible = text(diagnosis('Apple___Black_rot', 0.9), language)
      expect(visible).toContain(STRINGS[language].noTreatment)
      expect(visible).toContain('Apple') // an unknown crop keeps the name from the label text
      expect(visible).not.toContain(STRINGS[language].ghostLiftCurse) // no plan, so no "how to lift" line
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

/** HTML-escape text the way React does, so it can be compared with rendered markup. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;')

const execution = (label: string, c: number, extra: { saved?: { at: number; thumb: string } } = {}) => (
  <ExecutionScreen
    prediction={{ label, confidence: c }}
    mood={pickMood({ name: 'execution', prediction: { label, confidence: c } })}
    demoMode={false}
    action={{ label: 'ACTION', onClick: noop }}
    {...extra}
  />
)
const incurable = fc.constantFrom(...INCURABLE_LABELS)
const sure = fc.double({ min: 0.85, max: 1, noNaN: true })

describe('ExecutionScreen', () => {
  it('shows "Incurable: remove the plant" first and the doctor\'s sentence as the small second line, in both languages', () => {
    fc.assert(
      fc.property(lang, incurable, sure, (language, label, c) => {
        const t = STRINGS[language]
        const markup = html(execution(label, c), language)
        expect(markup).toContain(`<h1>${esc(t.executionTitle)}</h1><p class="ghost-line">${esc(t.executionGhost)}</p>`)
        const visible = text(execution(label, c), language)
        expect(visible.indexOf(t.executionGhost)).toBeGreaterThan(visible.indexOf(t.executionTitle))
      }),
    )
  })

  it('shows the crop, the disease, the confidence, Doctor Blight and Leafy looking concerned', () => {
    fc.assert(
      fc.property(lang, incurable, sure, (language, label, c) => {
        const t = STRINGS[language]
        const markup = html(execution(label, c), language)
        const visible = text(execution(label, c), language)
        const { crop, disease } = LABEL_NAMES[language][label]
        expect(visible).toContain(crop)
        expect(visible).toContain(disease)
        expect(visible).toMatch(new RegExp(`${t.factConfidence} \\d{2,3}%`))
        expect(markup).toContain('class="doctor"')
        expect(markup).toContain('data-mood="sentencing"')
        expect(markup).toContain('leafy--concerned')
        expect(markup).not.toContain('leafy--celebrating')
        expect(visible).not.toContain('___')
        expect(visible).toContain('ACTION')
      }),
    )
  })

  it('has a wax seal with an icon and the word INCURABLE (ناقابل علاج in Urdu), so meaning never depends on colour or motion', () => {
    fc.assert(
      fc.property(lang, incurable, (language, label) => {
        const t = STRINGS[language]
        const markup = html(execution(label, 0.9), language)
        expect(markup).toMatch(
          new RegExp(`<div class="seal-slot"><div class="seal seal--incurable"><svg class="seal__icon"[^>]*aria-hidden="true"[^>]*>.*?</svg><span class="seal__text">${t.executionSealText}</span></div></div>`),
        )
      }),
    )
    expect(html(execution(INCURABLE_LABELS[0], 0.9), 'en')).toContain('>INCURABLE<')
    expect(html(execution(INCURABLE_LABELS[0], 0.9), 'ur')).toContain('>ناقابل علاج<')
  })

  it('shows the Quarantine Orders first, then the treatment plan, and the officer line last', () => {
    fc.assert(
      fc.property(lang, incurable, sure, (language, label, c) => {
        const t = STRINGS[language]
        const visible = text(execution(label, c), language)
        const plan = treatments[label][language]
        const orders = [t.quarantineUproot, t.quarantineBag, t.quarantineWash, t.quarantineCheck]
        // Every part appears, in this order, with nothing out of place.
        const inOrder = [t.executionTitle, t.executionGhost, t.quarantineTitle, ...orders, t.treatmentPlan, ...plan.steps, plan.officer!]
        let from = 0
        for (const part of inOrder) {
          const at = visible.indexOf(part, from)
          expect(at, part).toBeGreaterThanOrEqual(from)
          from = at + part.length
        }
        // The officer line is the last thing on the screen, before only the action button.
        expect(plan.officer).toBeTruthy()
        expect(visible.lastIndexOf(plan.officer!)).toBe(from - plan.officer!.length)
        expect(visible.slice(from).trim()).toBe('ACTION')
      }),
    )
  })

  it('gives the four quarantine orders as a numbered list: uproot, bag and destroy, wash hands and tools, check nearby plants', () => {
    for (const language of LANGS) {
      const t = STRINGS[language]
      const markup = html(execution(INCURABLE_LABELS[1], 0.95), language)
      expect(markup).toContain(`<h2 class="treatment-list__title">${esc(t.quarantineTitle)}</h2>`)
      const list = /<ol class="treatment-list__steps">(.*?)<\/ol>/.exec(markup)![1]
      expect([...list.matchAll(/<li>(.*?)<\/li>/g)].map((m) => m[1])).toEqual(
        [t.quarantineUproot, t.quarantineBag, t.quarantineWash, t.quarantineCheck].map(esc),
      )
    }
  })

  it('never shows the "ask an officer" line twice, and never before the Quarantine Orders', () => {
    for (const language of LANGS) {
      for (const label of INCURABLE_LABELS) {
        const visible = text(execution(label, 0.9), language)
        const officer = treatments[label][language].officer!
        expect(visible.split(officer)).toHaveLength(2)
        expect(visible.indexOf(officer)).toBeGreaterThan(visible.indexOf(STRINGS[language].quarantineTitle))
      }
    }
  })

  it('plays the sequence for a new scan, and not for a saved one, which also shows its photo and date', () => {
    const at = Date.UTC(2026, 10, 30, 8, 15)
    for (const language of LANGS) {
      const live = html(execution(INCURABLE_LABELS[0], 0.9), language)
      expect(live).toContain('class="card verdict"')
      expect(live).not.toContain('verdict--still')
      const saved = html(execution(INCURABLE_LABELS[0], 0.9, { saved: { at, thumb: 'data:image/jpeg;base64,AA' } }), language)
      expect(saved).toContain('class="card verdict verdict--still"')
      expect(saved).toContain('src="data:image/jpeg;base64,AA"')
      expect(text(execution(INCURABLE_LABELS[0], 0.9, { saved: { at, thumb: 'data:image/jpeg;base64,AA' } }), language)).toContain(formatDate(at, language))
    }
  })

  it('does not crash for any label, and has no external image request', () => {
    fc.assert(
      fc.property(lang, fc.string(), (language, label) => {
        const markup = html(execution(label, 0.9), language)
        expect(markup).not.toMatch(/<img[^>]*src="https?:/)
      }),
    )
  })
})

describe('the verdict on screen (decide to screen)', () => {
  /** What the app shows for a prediction: the same pure decide() the scan flow uses. */
  function shown(label: string, c: number, language: Lang) {
    const verdict = decide({ label, confidence: c })
    if (verdict.kind === 'retake') return { kind: verdict.kind, visible: text(retake, language) }
    if (verdict.kind === 'execution') return { kind: verdict.kind, visible: text(execution(label, c), language) }
    return { kind: verdict.kind, visible: text(diagnosis(label, c, { confirmWithOfficer: verdict.confirmWithOfficer }), language) }
  }

  it('shows the Execution wording if and only if the label is incurable and confidence is 0.85 or higher', () => {
    fc.assert(
      fc.property(lang, anyLabel, fc.double({ min: 0, max: 1, noNaN: true }), (language, label, c) => {
        const t = STRINGS[language]
        const { kind, visible } = shown(label, c, language)
        expect(visible.includes(t.executionTitle)).toBe(isIncurable(label) && c >= 0.85)
        expect(visible.includes(t.executionTitle)).toBe(kind === 'execution')
      }),
    )
  })

  it('never shows a crop or disease name, or any treatment, for a confidence below 0.70', () => {
    fc.assert(
      fc.property(lang, anyLabel, fc.double({ min: 0, max: 0.6999, noNaN: true }), (language, label, c) => {
        const t = STRINGS[language]
        const { kind, visible } = shown(label, c, language)
        expect(kind).toBe('retake')
        const { crop, disease } = LABEL_NAMES[language][label]
        expect(visible).not.toContain(crop)
        if (disease !== t.healthy) expect(visible).not.toContain(disease)
        for (const word of [t.treatmentPlan, t.careTips, t.quarantineTitle, t.confirmBeforeRemoving, t.executionTitle]) expect(visible).not.toContain(word)
      }),
    )
  })

  it('asks to confirm with an officer only for an incurable label from 0.70 up to 0.85', () => {
    fc.assert(
      fc.property(lang, anyLabel, fc.double({ min: 0.7, max: 1, noNaN: true }), (language, label, c) => {
        const t = STRINGS[language]
        const { kind, visible } = shown(label, c, language)
        expect(visible.includes(t.confirmBeforeRemoving)).toBe(isIncurable(label) && c < 0.85)
        if (visible.includes(t.confirmBeforeRemoving)) expect(kind).toBe('diagnosis')
      }),
    )
  })
})

describe('DiagnosisScreen: an incurable label that is not sure enough for the Execution verdict', () => {
  const unsure = fc.double({ min: 0.7, max: 0.8499999, noNaN: true })

  it('shows the normal diagnosis plus one line to confirm with an agriculture officer before removing the plant', () => {
    fc.assert(
      fc.property(lang, incurable, unsure, (language, label, c) => {
        const t = STRINGS[language]
        const verdict = decide({ label, confidence: c })
        expect(verdict).toMatchObject({ kind: 'diagnosis', confirmWithOfficer: true })
        const markup = html(diagnosis(label, c, { confirmWithOfficer: true }), language)
        const visible = text(diagnosis(label, c, { confirmWithOfficer: true }), language)
        expect(visible).toContain(t.diagnosisTitle)
        expect(visible).toContain(t.treatmentPlan)
        expect(markup).toContain(`<span>${esc(t.confirmBeforeRemoving)}</span>`)
        expect(markup).toMatch(/<p class="confirm-note" role="note"><svg class="confirm-note__icon"[^>]*aria-hidden="true"/)
        expect(markup.split(esc(t.confirmBeforeRemoving))).toHaveLength(2) // exactly one line
        expect(markup).not.toContain('class="seal') // no Execution seal
        expect(markup).not.toContain('class="doctor"')
      }),
    )
  })

  it('keeps the officer line last, after the extra line', () => {
    fc.assert(
      fc.property(lang, incurable, unsure, (language, label, c) => {
        const t = STRINGS[language]
        const visible = text(diagnosis(label, c, { confirmWithOfficer: true }), language)
        const officer = treatments[label][language].officer!
        expect(visible.indexOf(t.confirmBeforeRemoving)).toBeLessThan(visible.indexOf(officer))
        expect(visible.slice(visible.indexOf(officer) + officer.length).trim()).toBe('ACTION')
      }),
    )
  })

  it('does not show the extra line for a curable disease or a healthy plant', () => {
    fc.assert(
      fc.property(
        lang,
        fc.constantFrom(...CLASS_LABELS.filter((l) => !isIncurable(l))),
        fc.double({ min: 0.7, max: 1, noNaN: true }),
        (language, label, c) => {
          const verdict = decide({ label, confidence: c })
          expect(verdict).toMatchObject({ kind: 'diagnosis', confirmWithOfficer: false })
          expect(text(diagnosis(label, c), language)).not.toContain(STRINGS[language].confirmBeforeRemoving)
        },
      ),
    )
  })
})
describe.each(LANGS)('ErrorScreen (%s)', (language) => {
  const t = STRINGS[language]
  const error = (kind: (typeof SCAN_ERROR_KINDS)[number]) => <ErrorScreen kind={kind} mood="oops" onBack={noop} />

  it('gives every error kind a title, a message and a back button, and no diagnosis', () => {
    for (const kind of SCAN_ERROR_KINDS) {
      const visible = text(error(kind), language)
      expect(visible).toContain(t.back)
      expect(visible).not.toContain(t.diagnosisTitle)
      expect(visible).not.toContain(t.factConfidence)
      expect(visible.length).toBeGreaterThan(30)
    }
  })

  it('has a Leafy who says oops', () => {
    for (const kind of SCAN_ERROR_KINDS) {
      const markup = html(error(kind), language)
      expect(markup).toContain('leafy--oops')
      expect(markup).toContain(t.leafyOops)
    }
  })

  it('explains each kind differently', () => {
    const texts = SCAN_ERROR_KINDS.map((kind) => text(error(kind), language))
    expect(new Set(texts).size).toBe(SCAN_ERROR_KINDS.length)
  })
})

describe('HistoryScreen', () => {
  const entry = (n: number, label: string = CLASS_LABELS[n % CLASS_LABELS.length]): HistoryEntry => ({
    id: `id${n}`,
    label,
    confidence: 0.9,
    thumb: 'data:image/jpeg;base64,AA',
    at: Date.UTC(2026, 10, 1 + (n % 28), 9, 0),
  })
  const screen = (entries: HistoryEntry[]) => <HistoryScreen entries={entries} onOpen={noop} onClear={noop} onBack={noop} />

  it('shows "Past hauntings" as the small second line under the title, in both languages', () => {
    for (const language of LANGS) {
      const t = STRINGS[language]
      const markup = html(screen([entry(1)]), language)
      expect(markup).toContain(`<h1>${t.historyTitle}</h1><p class="ghost-line">${t.ghostPastHauntings}</p>`)
    }
  })

  it('shows a friendly message and no clear button when there are no scans', () => {
    for (const language of LANGS) {
      const t = STRINGS[language]
      const visible = text(screen([]), language)
      expect(visible).toContain(t.historyTitle)
      expect(visible).toContain(t.historyEmpty)
      expect(visible).not.toContain(t.historyClear)
      expect(visible).toContain(t.back)
    }
  })

  it('lists each scan with its crop, result, percentage and date, newest first, in the chosen language', () => {
    for (const language of LANGS) {
      const entries = [entry(3), entry(2), entry(1)]
      const visible = text(screen(entries), language)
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
    const markup = html(screen(entries), 'ur')
    expect(markup.match(/class="history-item"/g)).toHaveLength(20)
    expect(markup.match(/icon-directional/g)).toHaveLength(20)
    expect(markup.match(/src="data:image\/jpeg;base64,AA"/g)).toHaveLength(20)
  })

  it('starts with the clear button, not the confirmation question', () => {
    expect(html(screen([entry(1)]), 'en')).not.toContain('alertdialog')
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
