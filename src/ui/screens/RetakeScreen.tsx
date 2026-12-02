import { useI18n } from '../../i18n/i18nContext'
import { BigButton } from '../components/BigButton'

interface RetakeScreenProps {
  onRetake: () => void
}

/**
 * Shown when the model is not sure enough (confidence below 70%).
 * It takes no prediction, so it cannot show a crop, a disease or a treatment.
 */
export function RetakeScreen({ onRetake }: RetakeScreenProps) {
  const { t } = useI18n()
  return (
    <main className="screen">
      <header>
        <h1>{t.retakeTitle}</h1>
        <p className="lead">{t.retakeLead}</p>
      </header>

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
