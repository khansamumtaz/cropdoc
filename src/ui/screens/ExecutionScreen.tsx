import type { Mood } from '../../core/leafyMood'
import { lookupTreatment } from '../../core/labels'
import type { Prediction } from '../../core/types'
import { treatments } from '../../data/treatmentsData'
import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'
import { DemoNote } from '../components/DemoNote'
import { DoctorBlight } from '../components/DoctorBlight'
import { Leafy } from '../components/Leafy'
import { ResultFacts } from '../components/ResultFacts'
import { TreatmentList } from '../components/TreatmentList'
import { WaxSeal } from '../components/WaxSeal'

interface ExecutionScreenProps {
  /** An incurable label with confidence 0.85 or higher (`decide()` gives this screen only for those). */
  prediction: Prediction
  /** Leafy's mood, from `pickMood` (concerned). */
  mood: Mood
  demoMode: boolean
  /** The one big button under the result, for example "Scan another leaf" or "Back". */
  action: { label: string; onClick: () => void }
  /** Set when showing a saved scan from the history. The sequence does not replay for a saved scan. */
  saved?: { at: number; thumb: string }
}

/**
 * The Execution verdict for an incurable disease.
 * The clear label comes first ("Incurable: remove the plant"), with the doctor's sentence as the small second line.
 * Doctor Blight's lenses turn red and a wax seal stamps INCURABLE (a short CSS sequence that plays once).
 * Quarantine Orders come before the treatment plan, and the officer line is always last.
 */
export function ExecutionScreen({ prediction, mood, demoMode, action, saved }: ExecutionScreenProps) {
  const { t, lang } = useI18n()
  const plan = lookupTreatment(prediction.label, treatments)?.[lang]
  const orders = [t.quarantineUproot, t.quarantineBag, t.quarantineWash, t.quarantineCheck]

  return (
    <main className="screen">
      <header className="result-hero">
        <Leafy mood={mood} className="leafy--medium" />
        <div>
          <h1>{t.executionTitle}</h1>
          <p className="ghost-line">{t.executionGhost}</p>
        </div>
      </header>

      {demoMode && <DemoNote />}

      <section className={`card verdict${saved !== undefined ? ' verdict--still' : ''}`}>
        <div className="verdict__stage">
          <DoctorBlight mood="sentencing" />
          <WaxSeal text={t.executionSealText} />
        </div>
        {saved !== undefined && <img className="diagnosis__photo" src={saved.thumb} alt={t.historyThumbAlt} />}
        <ResultFacts label={prediction.label} confidence={prediction.confidence} at={saved?.at} />
      </section>

      <TreatmentList title={t.quarantineTitle} steps={orders} />

      {plan ? (
        <TreatmentList title={t.treatmentPlan} steps={plan.steps} officer={plan.officer} />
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
