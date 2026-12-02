import { formatPercent } from '../../core/format'
import { lookupTreatment, parseLabel } from '../../core/labels'
import type { Prediction } from '../../core/types'
import { treatments } from '../../data/treatmentsData'
import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'
import { DemoNote } from '../components/DemoNote'
import { SeverityBadge } from '../components/SeverityBadge'
import { TreatmentList } from '../components/TreatmentList'

interface DiagnosisScreenProps {
  /** A prediction that already passed the 70% confidence check. */
  prediction: Prediction
  demoMode: boolean
  /** The one big button under the result, for example "Scan another leaf" or "Back". */
  action: { label: string; onClick: () => void }
  /** Set when showing a saved scan from the history: when it was scanned and its small photo. */
  saved?: { at: number; thumb: string }
}

/** Crop, disease, confidence, severity and the treatment plan for one diagnosis, in the chosen language. */
export function DiagnosisScreen({ prediction, demoMode, action, saved }: DiagnosisScreenProps) {
  const { t, lang, names, date } = useI18n()
  const healthy = parseLabel(prediction.label)?.isHealthy ?? false
  const { crop, disease } = names(prediction.label)
  const plan = lookupTreatment(prediction.label, treatments)?.[lang]

  return (
    <main className="screen">
      <h1>{t.diagnosisTitle}</h1>

      {demoMode && <DemoNote />}

      <section className="card diagnosis">
        {saved !== undefined && <img className="diagnosis__photo" src={saved.thumb} alt={t.historyThumbAlt} />}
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
            <dd>{formatPercent(prediction.confidence)}</dd>
          </div>
          {saved !== undefined && (
            <div>
              <dt>{t.factDate}</dt>
              <dd>{date(saved.at)}</dd>
            </div>
          )}
        </dl>
        <SeverityBadge severity={healthy ? 'healthy' : 'disease'} label={healthy ? t.healthy : t.severityDisease} />
      </section>

      {plan ? (
        <TreatmentList title={healthy ? t.careTips : t.treatmentPlan} steps={plan.steps} officer={plan.officer} />
      ) : (
        <section className="card">
          <h2>{t.treatmentPlan}</h2>
          <p>{t.noTreatment}</p>
        </section>
      )}

      <BigButton onClick={action.onClick}>{action.label}</BigButton>
    </main>
  )
}
