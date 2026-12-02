import { useI18n } from '../../i18n/i18nContext'

/** Small note shown whenever the mock predictor is active, so sample results are never mistaken for real ones. */
export function DemoNote() {
  const { t } = useI18n()
  return (
    <p className="demo-note" role="note">
      <strong>{t.demoModeTitle}</strong>
      <span>{t.demoModeText}</span>
    </p>
  )
}
