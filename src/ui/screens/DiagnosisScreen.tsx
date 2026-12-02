import { formatPercent } from '../../core/format'
import { lookupTreatment, parseLabel } from '../../core/labels'
import type { Prediction } from '../../core/types'
import { treatments } from '../../data/treatmentsData'
import { displayNamesEn } from '../../i18n/labelNames.en'
import { BigButton } from '../components/BigButton'
import { DemoNote } from '../components/DemoNote'
import { SeverityBadge } from '../components/SeverityBadge'
import { TreatmentList } from '../components/TreatmentList'

interface DiagnosisScreenProps {
  /** A prediction that already passed the 70% confidence check. */
  prediction: Prediction
  demoMode: boolean
  onScanAnother: () => void
}

/** Crop, disease, confidence, severity and the treatment plan for one diagnosis. */
export function DiagnosisScreen({ prediction, demoMode, onScanAnother }: DiagnosisScreenProps) {
  const healthy = parseLabel(prediction.label)?.isHealthy ?? false
  const names = displayNamesEn(prediction.label)
  const plan = lookupTreatment(prediction.label, treatments)?.en

  return (
    <main className="screen">
      <h1>Diagnosis</h1>

      {demoMode && <DemoNote />}

      <section className="card diagnosis">
        <dl className="facts">
          <div>
            <dt>Crop</dt>
            <dd>{names.crop}</dd>
          </div>
          <div>
            <dt>Result</dt>
            <dd className="facts__main">{names.disease}</dd>
          </div>
          <div>
            <dt>Confidence</dt>
            <dd>{formatPercent(prediction.confidence)}</dd>
          </div>
        </dl>
        <SeverityBadge severity={healthy ? 'healthy' : 'disease'} label={healthy ? 'Healthy' : 'Disease detected'} />
      </section>

      {plan ? (
        <TreatmentList title={healthy ? 'Care Tips' : 'Treatment Plan'} steps={plan.steps} officer={plan.officer} />
      ) : (
        <section className="card">
          <h2>Treatment Plan</h2>
          <p>No advice is available for this result yet. Please ask a local agriculture officer.</p>
        </section>
      )}

      <BigButton onClick={onScanAnother}>Scan another leaf</BigButton>
    </main>
  )
}
