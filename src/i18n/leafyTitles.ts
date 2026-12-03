import type { Mood } from '../core/leafyMood'
import type { Strings } from './strings'

/** The i18n key of Leafy's accessible title for each mood. A missing mood is a compile error. */
export const LEAFY_TITLE_KEYS = {
  happy: 'leafyHappy',
  thinking: 'leafyThinking',
  celebrating: 'leafyCelebrating',
  concerned: 'leafyConcerned',
  oops: 'leafyOops',
} as const satisfies Record<Mood, keyof Strings>
