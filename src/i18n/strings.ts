import type { Lang } from '../core/lang'
import { en, type Strings } from './strings.en'
import { ur } from './strings.ur'

export type { Strings }

/** All UI text, by language. */
export const STRINGS: Readonly<Record<Lang, Strings>> = { en, ur }
