import type { ScanErrorKind } from './scanError'
import type { Decision, HistoryEntry, Prediction } from './types'

/**
 * The screens and how a scan moves between them.
 *
 *   home --photoChosen--> loading --scanDone(diagnosis)--> diagnosis
 *                                 --scanDone(execution)--> execution
 *                                 --scanDone(retake)-----> retake
 *                                 --scanFailed-----------> error
 *   diagnosis / execution / retake / error / history --backToHome--> home
 *
 *   home --openHistory--> history --openEntry--> saved --closeEntry--> history
 *
 * The `retake` screen carries no prediction, so a low-confidence scan has no label to show.
 * The `saved` screen shows a past result from the history. Saved entries were checked against the
 * 70% threshold when they were read from storage, and `decide()` picks the verdict to show again.
 */
export type Screen =
  | { name: 'home' }
  | { name: 'loading' }
  | { name: 'diagnosis'; prediction: Prediction; confirmWithOfficer: boolean }
  | { name: 'execution'; prediction: Prediction }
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

/** The screen for a finished scan. A retake has no prediction, so its screen has no label. */
function screenForDecision(decision: Decision): Screen {
  switch (decision.kind) {
    case 'diagnosis':
      return { name: 'diagnosis', prediction: decision.prediction, confirmWithOfficer: decision.confirmWithOfficer }
    case 'execution':
      return { name: 'execution', prediction: decision.prediction }
    case 'retake':
      return { name: 'retake' }
  }
}

/** Pure transition function. An event that does not fit the current screen is ignored. */
export function nextScreen(screen: Screen, event: ScanEvent): Screen {
  switch (event.type) {
    case 'photoChosen':
      return screen.name === 'home' ? { name: 'loading' } : screen
    case 'scanDone':
      return screen.name === 'loading' ? screenForDecision(event.decision) : screen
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
