import type { SiteSettings, Translated } from '../../../api/types'
import en from '../../../i18n/locales/en.json'
import sv from '../../../i18n/locales/sv.json'

/** Texten i en språkfil efter nyckel, t.ex. "hero.title". */
function lookup(file: object, key: string): string {
  let node: unknown = file
  for (const part of key.split('.')) node = (node as Record<string, unknown> | undefined)?.[part]
  return typeof node === 'string' ? node : ''
}

/** Texten som gäller när inget är ändrat. */
export const standardText = (key: string): Translated => ({ sv: lookup(sv, key), en: lookup(en, key) })

/** Texten som ska stå i fältet: den ändrade, annars standardtexten. */
export function shownText(settings: SiteSettings, key: string): Translated {
  const own = settings.texts[key]
  const standard = standardText(key)
  return { sv: own?.sv || standard.sv, en: own?.en || standard.en }
}

/** Lägger in texten från fältet. Tomt eller samma som standard sparas inte, så att standardtexten gäller. */
export function withText(settings: SiteSettings, key: string, shown: Translated): SiteSettings {
  const standard = standardText(key)
  const own = (text: string, standardValue: string) => (text.trim() === standardValue ? '' : text.trim())
  const text = { sv: own(shown.sv, standard.sv), en: own(shown.en, standard.en) }
  const texts = { ...settings.texts, [key]: text }
  if (!text.sv && !text.en) delete texts[key]
  return { ...settings, texts }
}
