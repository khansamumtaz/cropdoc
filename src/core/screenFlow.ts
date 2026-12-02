import type { ScanErrorKind } from './scanError'
import type { Decision, HistoryEntry, Prediction } from './types'

/**
 * The screens and how a scan moves between them.
 *
 *   home --photoChosen--> loading --scanDone(diagnosis)--> diagnosis
 *                                 --scanDone(retake)-----> retake
 *                                 --scanFailed-----------> error
 *   diagnosis / retake / error / history --backToHome--> home
 *
 *   home --openHistory--> history --openEntry--> saved --closeEntry--> history
 *
 * The `retake` screen carries no prediction, so a low-confidence scan has no label to show.
 * The `saved` screen shows a past diagnosis from the history. Saved entries were checked
 * against the 70% threshold when they were read from storage.
 */
export type Screen =
  | { name: 'home' }
  | { name: 'loading' }
  | { name: 'diagnosis'; prediction: Prediction }
  | { name: 'retake' }
  | { name: 'error'; kind: ScanErrorKind }
  | { name: 'history' }
  | { name: 'saved'; entry: HistoryEntry }

export type ScanEvent =
  | { type: 'photoChosen' }
  | { type: 'scanDone'; decision: Decision }
  | { type: 'scanFailed'; kind: ScanErrorKind }
  | { type: 'backToHome' }
  | { type: 'openHistory' }
  | { type: 'openEntry'; entry: HistoryEntry }
  | { type: 'closeEntry' }

export const INITIAL_SCREEN: Screen = { name: 'home' }

/** Pure transition function. An event that does not fit the current screen is ignored. */
export function nextScreen(screen: Screen, event: ScanEvent): Screen {
  switch (event.type) {
    case 'photoChosen':
      return screen.name === 'home' ? { name: 'loading' } : screen
    case 'scanDone':
      if (screen.name !== 'loading') return screen
      return event.decision.kind === 'diagnosis'
        ? { name: 'diagnosis', prediction: event.decision.prediction }
        : { name: 'retake' }
    case 'scanFailed':
      return screen.name === 'loading' ? { name: 'error', kind: event.kind } : screen
    case 'backToHome':
      return screen.name === 'loading' ? screen : { name: 'home' }
    case 'openHistory':
      return screen.name === 'home' ? { name: 'history' } : screen
    case 'openEntry':
      return screen.name === 'history' ? { name: 'saved', entry: event.entry } : screen
    case 'closeEntry':
      return screen.name === 'saved' ? { name: 'history' } : screen
  }
}
