import { useI18n } from '../../i18n/i18nContext'

/** Shown while the photo is read and the model runs. */
export function LoadingScreen() {
  const { t } = useI18n()
  return (
    <main className="screen screen--center">
      <div className="spinner" aria-hidden="true" />
      <div role="status" aria-live="polite">
        <h1>{t.loadingTitle}</h1>
        <p className="lead">{t.loadingLead}</p>
      </div>
    </main>
  )
}
