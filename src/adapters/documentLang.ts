import { langAttributes, type Lang } from '../core/lang'

/** Set `<html lang>` and `<html dir>`. Urdu gives `dir="rtl"` and the whole page mirrors. */
export function applyDocumentLang(lang: Lang, root: HTMLElement = document.documentElement): void {
  const { lang: htmlLang, dir } = langAttributes(lang)
  root.lang = htmlLang
  root.dir = dir
}
