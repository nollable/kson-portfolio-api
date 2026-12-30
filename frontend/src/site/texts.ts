import type { SiteSettings } from '../api/types'
import i18n from '../i18n'
import en from '../i18n/locales/en.json'
import sv from '../i18n/locales/sv.json'
import { type Namespace, placeOf, type TextPage } from './textPlace'

const standards = new Map<Namespace, { sv: object; en: object }>([['translation', { sv, en }]])
let changed: SiteSettings['texts'] = {}

/** Lägger de ändrade texterna ovanpå standardtexterna. Tidigare ändringar försvinner först. */
function show(ns: Namespace): void {
  const standard = standards.get(ns)
  if (!standard) return
  // Utan deep läggs en kopia in. Annars skrivs ändringarna in i själva sv och en, och standardtexten är borta.
  i18n.addResourceBundle('sv', ns, standard.sv)
  i18n.addResourceBundle('en', ns, standard.en)
  for (const [name, text] of Object.entries(changed)) {
    const place = placeOf(name)
    if (place.ns !== ns) continue
    if (text.sv) i18n.addResource('sv', ns, place.key, text.sv)
    if (text.en) i18n.addResource('en', ns, place.key, text.en)
  }
}

/** Lägger in en sidas språkfiler. De ändrade texterna har oftast redan hämtats, så de läggs på direkt. */
export function addPageTexts(page: TextPage, texts: { sv: object; en: object }): void {
  standards.set(page, texts)
  show(page)
}

/** Anropas av applySite. */
export function setTexts(texts: SiteSettings['texts']): void {
  changed = texts
  for (const ns of standards.keys()) show(ns)
}
