import fc from 'fast-check'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { parseLabel } from '../../core/labels'
import { SCAN_ERROR_KINDS } from '../../core/scanError'
import { CLASS_LABELS } from '../../data/classes'
import { treatments } from '../../data/treatmentsData'
import { LABEL_NAMES_EN } from '../../i18n/labelNames.en'
import { DiagnosisScreen } from './DiagnosisScreen'
import { ErrorScreen } from './ErrorScreen'
import { HomeScreen } from './HomeScreen'
import { LoadingScreen } from './LoadingScreen'
import { RetakeScreen } from './RetakeScreen'

const noop = () => {}

/** Visible text of a rendered screen: tags removed, common entities decoded. */
function textOf(element: React.ReactElement): string {
  return renderToStaticMarkup(element)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
}

const anyLabel = fc.constantFrom(...CLASS_LABELS)
const confidence = fc.double({ min: 0.7, max: 1, noNaN: true })

describe('HomeScreen', () => {
  it('shows "Scan a Leaf" with a camera button and a gallery button', () => {
    const html = renderToStaticMarkup(<HomeScreen demoMode={false} onPhoto={noop} />)
    expect(textOf(<HomeScreen demoMode={false} onPhoto={noop} />)).toContain('Scan a Leaf')
    expect(html).toContain('Take a Photo')
    expect(html).toContain('Upload from Gallery')
    expect(html).toMatch(/<input[^>]*capture="environment"/)
    expect(html.match(/<input[^>]*accept="image\/\*"/g)).toHaveLength(2)
  })

  it('shows the "Demo mode" note only in demo mode', () => {
    expect(textOf(<HomeScreen demoMode onPhoto={noop} />)).toContain('Demo mode')
    expect(textOf(<HomeScreen demoMode={false} onPhoto={noop} />)).not.toContain('Demo mode')
  })
})

describe('LoadingScreen', () => {
  it('tells the user to wait', () => {
    expect(textOf(<LoadingScreen />)).toContain('Checking your leaf')
  })
})

describe('RetakeScreen', () => {
  const text = textOf(<RetakeScreen onRetake={noop} />)

  it('shows "Retake Photo" and the three tips', () => {
    expect(text).toContain('Retake Photo')
    expect(text).toContain('Use good light.')
    expect(text).toContain('Show one leaf only.')
    expect(text).toContain('Fill the frame with the leaf.')
  })

  it('shows no crop, disease, confidence or treatment', () => {
    for (const { crop, disease } of Object.values(LABEL_NAMES_EN)) {
      expect(text).not.toContain(crop)
      if (disease !== 'Healthy') expect(text).not.toContain(disease)
    }
    expect(text).not.toContain('Treatment')
    expect(text).not.toContain('Diagnosis')
    expect(text).not.toContain('Confidence')
    expect(text).not.toMatch(/\d+%/)
  })
})

describe('DiagnosisScreen', () => {
  it('shows crop, disease, confidence, severity and a button to scan again', () => {
    fc.assert(
      fc.property(anyLabel, confidence, (label, c) => {
        const text = textOf(<DiagnosisScreen prediction={{ label, confidence: c }} demoMode={false} onScanAnother={noop} />)
        const { crop, disease } = LABEL_NAMES_EN[label]
        expect(text).toContain(crop)
        expect(text).toContain(disease)
        expect(text).toMatch(/Confidence \d{2,3}%/)
        expect(text).toContain(parseLabel(label)!.isHealthy ? 'Healthy' : 'Disease detected')
        expect(text).toContain('Scan another leaf')
        expect(text).not.toContain('Demo mode')
      }),
    )
  })

  it('never shows a raw label key', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        const text = textOf(<DiagnosisScreen prediction={{ label, confidence: 0.9 }} demoMode={false} onScanAnother={noop} />)
        expect(text).not.toContain('___')
        expect(text).not.toContain('Pepper,_bell')
      }),
    )
  })

  it('shows the English treatment steps, with the officer line last on disease screens only', () => {
    fc.assert(
      fc.property(anyLabel, (label) => {
        const text = textOf(<DiagnosisScreen prediction={{ label, confidence: 0.85 }} demoMode={false} onScanAnother={noop} />)
        const plan = treatments[label].en
        let last = -1
        for (const step of plan.steps) {
          const at = text.indexOf(step)
          expect(at, step).toBeGreaterThan(last)
          last = at
        }
        if (parseLabel(label)!.isHealthy) {
          expect(text).toContain('Care Tips')
          expect(text).not.toContain('agriculture officer')
        } else {
          expect(text).toContain('Treatment Plan')
          expect(plan.officer).toBeTruthy()
          expect(text.indexOf(plan.officer!)).toBeGreaterThan(last)
        }
      }),
    )
  })

  it('shows the "Demo mode" note in demo mode', () => {
    const text = textOf(<DiagnosisScreen prediction={{ label: CLASS_LABELS[0], confidence: 0.9 }} demoMode onScanAnother={noop} />)
    expect(text).toContain('Demo mode')
  })

  it('shows a safe fallback for a label with no treatment', () => {
    const text = textOf(<DiagnosisScreen prediction={{ label: 'Apple___Black_rot', confidence: 0.9 }} demoMode={false} onScanAnother={noop} />)
    expect(text).toContain('Apple')
    expect(text).toContain('Black rot')
    expect(text).toContain('No advice is available for this result yet')
    expect(text).toContain('agriculture officer')
  })

  it('does not crash on a garbage label', () => {
    fc.assert(
      fc.property(fc.string(), (label) => {
        expect(() => renderToStaticMarkup(<DiagnosisScreen prediction={{ label, confidence: 0.9 }} demoMode={false} onScanAnother={noop} />)).not.toThrow()
      }),
    )
  })
})

describe('ErrorScreen', () => {
  it('gives every error kind a title, a message and a Back button, and no diagnosis', () => {
    for (const kind of SCAN_ERROR_KINDS) {
      const text = textOf(<ErrorScreen kind={kind} onBack={noop} />)
      expect(text.length).toBeGreaterThan(30)
      expect(text).toContain('Back')
      expect(text).not.toContain('Diagnosis')
      expect(text).not.toContain('Confidence')
    }
  })

  it('explains each kind differently', () => {
    const texts = SCAN_ERROR_KINDS.map((kind) => textOf(<ErrorScreen kind={kind} onBack={noop} />))
    expect(new Set(texts).size).toBe(SCAN_ERROR_KINDS.length)
  })
})
