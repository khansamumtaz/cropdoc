import type { Mood } from '../../core/leafyMood'
import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'
import { Leafy } from '../components/Leafy'
import { Mist } from '../components/Mist'

interface RetakeScreenProps {
  /** Leafy's mood, from `pickMood` (oops). */
  mood: Mood
  onRetake: () => void
}

/**
 * Shown when the model is not sure enough (confidence below 70%).
 * It takes no prediction, so it cannot show a crop, a disease or a treatment.
 * The thick mist behind it explains why: the photo was not clear enough. The ghost line says so in words.
 */
export function RetakeScreen({ mood, onRetake }: RetakeScreenProps) {
  const { t } = useI18n()
  return (
    <main className="screen">
      <Mist density="thick" />

      <header className="result-hero">
        <Leafy mood={mood} className="leafy--medium" />
        <div>
          <h1>{t.retakeTitle}</h1>
          <p className="ghost-line">{t.ghostMistThick}</p>
        </div>
      </header>
      <p className="lead">{t.retakeLead}</p>

      <section className="card">
        <h2>{t.retakeTipsTitle}</h2>
        <ul className="tips">
          <li>{t.tipLight}</li>
          <li>{t.tipOneLeaf}</li>
          <li>{t.tipFillFrame}</li>
        </ul>
      </section>

      <BigButton onClick={onRetake}>{t.retakeButton}</BigButton>
    </main>
  )
}
