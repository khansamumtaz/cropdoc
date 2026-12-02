import type { ScanErrorKind } from '../../core/scanError'
import { useI18n } from '../../i18n/i18nContext'
import type { Strings } from '../../i18n/strings'
import { BigButton } from '../components/BigButton'

interface ErrorScreenProps {
  kind: ScanErrorKind
  onBack: () => void
}

/** The title key and the message key for each kind of error. */
const KEYS = {
  modelLoad: ['errModelLoadTitle', 'errModelLoadMessage'],
  labelMismatch: ['errLabelTitle', 'errLabelMessage'],
  image: ['errImageTitle', 'errImageMessage'],
  unknown: ['errUnknownTitle', 'errUnknownMessage'],
} as const satisfies Record<ScanErrorKind, readonly [keyof Strings, keyof Strings]>

/** Clear message and a way back. No diagnosis is ever shown here. */
export function ErrorScreen({ kind, onBack }: ErrorScreenProps) {
  const { t } = useI18n()
  const [titleKey, messageKey] = KEYS[kind]
  return (
    <main className="screen">
      <header>
        <h1>{t[titleKey]}</h1>
        <p className="lead">{t[messageKey]}</p>
      </header>
      <BigButton onClick={onBack}>{t.back}</BigButton>
    </main>
  )
}
