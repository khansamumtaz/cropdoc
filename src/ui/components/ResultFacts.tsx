import { formatPercent } from '../../core/format'
import { useI18n } from '../../i18n/i18nContext'

interface ResultFactsProps {
  label: string
  confidence: number
  /** Set for a saved scan: when it was scanned. */
  at?: number
}

/** Crop, result, confidence (and the date for a saved scan), in the chosen language. */
export function ResultFacts({ label, confidence, at }: ResultFactsProps) {
  const { t, names, date } = useI18n()
  const { crop, disease } = names(label)
  return (
    <dl className="facts">
      <div>
        <dt>{t.factCrop}</dt>
        <dd>{crop}</dd>
      </div>
      <div>
        <dt>{t.factResult}</dt>
        <dd className="facts__main">{disease}</dd>
      </div>
      <div>
        <dt>{t.factConfidence}</dt>
        <dd>{formatPercent(confidence)}</dd>
      </div>
      {at !== undefined && (
        <div>
          <dt>{t.factDate}</dt>
          <dd>{date(at)}</dd>
        </div>
      )}
    </dl>
  )
}
