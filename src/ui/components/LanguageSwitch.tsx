import { useI18n } from '../../i18n/i18nContext'

/**
 * "English / اردو" switch. Each label is written in its own language and script,
 * so it stays readable whichever language is on. The change is instant and is remembered.
 */
export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="language-switch" role="group" aria-label={t.languageLabel}>
      <button type="button" lang="en" dir="ltr" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
        English
      </button>
      <button type="button" lang="ur" dir="rtl" aria-pressed={lang === 'ur'} onClick={() => setLang('ur')}>
        اردو
      </button>
    </div>
  )
}
