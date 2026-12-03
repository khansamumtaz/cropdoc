import type { Mood } from '../../core/leafyMood'
import { useI18n } from '../../i18n/i18nContext'
import { Leafy } from '../components/Leafy'

interface LoadingScreenProps {
  /** Leafy's mood, from `pickMood` (thinking). */
  mood: Mood
  /** A local preview (object URL) of the photo being checked, or null if the browser cannot make one. */
  previewUrl: string | null
}

/**
 * Shown while the photo is read and the model runs.
 * Leafy holds a lantern that sweeps across the photo: the light shows the leaf is being checked right now.
 * The text below says the same, and the lantern stands still for users who prefer reduced motion.
 */
export function LoadingScreen({ mood, previewUrl }: LoadingScreenProps) {
  const { t } = useI18n()
  return (
    <main className="screen screen--center">
      <div className="preview">
        {previewUrl !== null && <img className="preview__photo" src={previewUrl} alt={t.loadingPreviewAlt} />}
        <div className="lantern-track" aria-hidden="true">
          <div className="lantern-sweeper">
            <Leafy mood={mood} decorative className="leafy--small" />
          </div>
        </div>
      </div>
      <div role="status" aria-live="polite">
        <h1>{t.loadingTitle}</h1>
        <p className="lead">{t.loadingLead}</p>
      </div>
    </main>
  )
}
