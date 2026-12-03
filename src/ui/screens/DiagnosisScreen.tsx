import { lookupTreatment, parseLabel } from '../../core/labels'
import type { Mood } from '../../core/leafyMood'
import type { Prediction } from '../../core/types'
import { treatments } from '../../data/treatmentsData'
import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'
import { DemoNote } from '../components/DemoNote'
import { Leafy } from '../components/Leafy'
import { ResultFacts } from '../components/ResultFacts'
import { SeverityBadge } from '../components/SeverityBadge'
import { Sparkles } from '../components/Sparkles'
import { TreatmentList } from '../components/TreatmentList'

interface DiagnosisScreenProps {
  /** A prediction that already passed the 70% confidence check. */
  prediction: Prediction
  /** Leafy's mood, from `pickMood` (celebrating for a healthy plant, concerned for a disease). */
  mood: Mood
  /**
   * True for an incurable disease that was not sure enough (below 85%) for the Execution verdict.
   * The screen then tells the user to confirm with an agriculture officer before removing the plant.
   */
  confirmWithOfficer?: boolean
  demoMode: boolean
  /** The one big button under the result, for example "Scan another leaf" or "Back". */
  action: { label: string; onClick: () => void }
  /** Set when showing a saved scan from the history: when it was scanned and its small photo. */
  saved?: { at: number; thumb: string }
}

/** Small note with an icon and text. Used for the "confirm with an officer" line. */
function InfoIcon() {
  return (
    <svg className="confirm-note__icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 11v5.5" />
      <circle cx="12" cy="7.6" r="0.6" fill="currentColor" />
    </svg>
  )
}

/**
 * Crop, disease, confidence, severity and the treatment plan for one diagnosis, in the chosen language.
 * The clear label comes first (the severity badge has text and an icon). The ghost line under it
 * ("Curse detected" / "No curse found") is the small second line. A healthy plant also gets a few sparkles.
 */
export function DiagnosisScreen({ prediction, mood, confirmWithOfficer = false, demoMode, action, saved }: DiagnosisScreenProps) {
  const { t, lang } = useI18n()
  const healthy = parseLabel(prediction.label)?.isHealthy ?? false
  const plan = lookupTreatment(prediction.label, treatments)?.[lang]

  return (
    <main className="screen">
      <header className="result-hero">
        <div className="result-hero__mascot">
          <Leafy mood={mood} className="leafy--medium" />
          {healthy && <Sparkles />}
        </div>
        <h1>{t.diagnosisTitle}</h1>
      </header>

      {demoMode && <DemoNote />}

      <section className="card diagnosis">
        {saved !== undefined && <img className="diagnosis__photo" src={saved.thumb} alt={t.historyThumbAlt} />}
        <ResultFacts label={prediction.label} confidence={prediction.confidence} at={saved?.at} />
        <div>
          <SeverityBadge severity={healthy ? 'healthy' : 'disease'} label={healthy ? t.healthy : t.severityDisease} />
          <p className="ghost-line">{healthy ? t.ghostNoCurse : t.ghostCurseFound}</p>
        </div>
      </section>

      {confirmWithOfficer && (
        <p className="confirm-note" role="note">
          <InfoIcon />
          <span>{t.confirmBeforeRemoving}</span>
        </p>
      )}

      {plan ? (
        <TreatmentList
          title={healthy ? t.careTips : t.treatmentPlan}
          subtitle={healthy ? undefined : t.ghostLiftCurse}
          steps={plan.steps}
          officer={plan.officer}
        />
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
