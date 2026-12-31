/**
 * Sidorna med egna språkfiler, som laddas först när sidan öppnas. I inställningarna står sidans namn först:
 * "mc.garage.lead" är garage.lead i mc.sv.json. Resten av nycklarna finns i sv.json.
 * En ny sida läggs till här, i TEXT_GROUPS i siteForm.ts, i siteTexts.ts och i SiteSettingsRules.TEXT_KEYS i backend.
 */
export const TEXT_PAGES = ['mc'] as const

export type TextPage = (typeof TEXT_PAGES)[number]
export type Namespace = 'translation' | TextPage

/** Var en text i inställningarna finns: språkfilen, och nyckeln i den. */
export function placeOf(key: string): { ns: Namespace; key: string } {
  const page = TEXT_PAGES.find((name) => key.startsWith(`${name}.`))
  return page ? { ns: page, key: key.slice(page.length + 1) } : { ns: 'translation', key }
}
