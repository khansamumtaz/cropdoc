import type { Mood } from '../../core/leafyMood'
import type { ScanErrorKind } from '../../core/scanError'
import { useI18n } from '../../i18n/i18nContext'
import type { Strings } from '../../i18n/strings'
import { BigButton } from '../components/BigButton'
import { Leafy } from '../components/Leafy'

interface ErrorScreenProps {
  kind: ScanErrorKind
  /** Leafy's mood, from `pickMood` (oops). */
  mood: Mood
  onBack: () => void
}

/** The title key and the message key for each kind of error. */
const KEYS = {
  modelLoad: ['errModelLoadTitle', 'errModelLoadMessage'],
  labelMismatch: ['errLabelTitle', 'errLabelMessage'],
  image: ['errImageTitle', 'errImageMessage'],
  unknown: ['errUnknownTitle', 'errUnknownMessage'],
} as const satisfies Record<ScanErrorKind, readonly [keyof Strings, keyof Strings]>

/** Clear message, a friendly Leafy saying oops, and a way back. No diagnosis is ever shown here. */
export function ErrorScreen({ kind, mood, onBack }: ErrorScreenProps) {
  const { t } = useI18n()
  const [titleKey, messageKey] = KEYS[kind]
  return (
    <main className="screen">
      <header className="result-hero">
        <Leafy mood={mood} className="leafy--medium" />
        <h1>{t[titleKey]}</h1>
      </header>
      <p className="lead">{t[messageKey]}</p>
      <BigButton onClick={onBack}>{t.back}</BigButton>
    </main>
  )
}
