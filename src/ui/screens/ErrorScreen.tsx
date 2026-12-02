import type { ScanErrorKind } from '../../core/scanError'
import { BigButton } from '../components/BigButton'

interface ErrorScreenProps {
  kind: ScanErrorKind
  onBack: () => void
}

const MESSAGES: Record<ScanErrorKind, { title: string; message: string }> = {
  modelLoad: {
    title: 'Scanner not ready',
    message: 'The leaf scanner could not start. Check your internet connection and try again.',
  },
  labelMismatch: {
    title: 'Setup problem',
    message: 'The model and its list of plant names do not match, so no result can be shown. Please tell the app owner.',
  },
  image: {
    title: 'Photo problem',
    message: 'We could not read this photo. Please try a different photo.',
  },
  unknown: {
    title: 'Something went wrong',
    message: 'Something went wrong. Please try again.',
  },
}

/** Clear message and a way back. No diagnosis is ever shown here. */
export function ErrorScreen({ kind, onBack }: ErrorScreenProps) {
  const { title, message } = MESSAGES[kind]
  return (
    <main className="screen">
      <header>
        <h1>{title}</h1>
        <p className="lead">{message}</p>
      </header>
      <BigButton onClick={onBack}>Back</BigButton>
    </main>
  )
}
