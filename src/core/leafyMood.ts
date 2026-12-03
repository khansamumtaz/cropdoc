import { parseLabel } from './labels'
import type { Screen } from './screenFlow'

/** How Leafy the ghost feels. The mood explains the state of the app. */
export type Mood = 'happy' | 'thinking' | 'celebrating' | 'concerned' | 'oops'

export const MOODS: readonly Mood[] = ['happy', 'thinking', 'celebrating', 'concerned', 'oops']

/**
 * Pick Leafy's mood from the current screen. Pure and total: every screen gives exactly one mood.
 *
 * - home, history: `happy` (ready to scan)
 * - loading: `thinking` (the model is running)
 * - diagnosis or saved scan of a healthy plant: `celebrating`
 * - diagnosis or saved scan of a disease: `concerned`
 * - execution verdict (an incurable disease): always `concerned`
 * - retake and error: `oops`
 *
 * A label that is not a known healthy class is never celebrated: only an explicit "healthy" label
 * gives `celebrating`, so a disease (or an unknown label) can never get a happy mood.
 */
export function pickMood(screen: Screen): Mood {
  switch (screen.name) {
    case 'home':
    case 'history':
      return 'happy'
    case 'loading':
      return 'thinking'
    case 'diagnosis':
      return moodForLabel(screen.prediction.label)
    case 'saved':
      return moodForLabel(screen.entry.label)
    case 'execution':
      return 'concerned'
    case 'retake':
    case 'error':
      return 'oops'
  }
}

function moodForLabel(label: string): Mood {
  return parseLabel(label)?.isHealthy === true ? 'celebrating' : 'concerned'
}
