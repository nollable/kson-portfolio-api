import type { SiteDraft, SiteSettings } from '../api/types'
import i18n from '../i18n'
import en from '../i18n/locales/en.json'
import sv from '../i18n/locales/sv.json'
import { setFeatures } from './features'
import { setFigure } from './figure'
import { setLists } from './lists'
import { setSections } from './sections'
import { setSituation } from './situation'
import { setTheme } from './theme'
import { setWeatherOn } from './weather'

/** Så länge får sidan vänta på inställningarna. Kommer de senare än så visas standardsidan. */
export const MAX_WAIT_MS = 800

let preview: 'draft' | 'published' | null = null

/** Om sidan är en förhandsvisning. Gäller tills sidan laddas om, även när man klickar sig vidare på sajten. */
export const isPreview = (): boolean => preview !== null

/** Om förhandsvisningen har ett utkast att visa. Annars visar den det som är publicerat. */
export const previewHasDraft = (): boolean => preview === 'draft'

async function fetchJson<T>(path: string, signal: AbortSignal): Promise<T> {
  // manual: utan inloggning svarar Cloudflare Access med en redirect, som inte ska följas. Den räknas som ett fel.
  const res = await fetch(path, { headers: { Accept: 'application/json' }, redirect: 'manual', signal })
  if (!res.ok) throw new Error(`${res.status} (${path})`)
  return (await res.json()) as T
}

/** Lägger de ändrade texterna ovanpå sv.json och en.json, och sätter listorna, sektionerna, situationen, temat, figurens kläder och rörelser, vädret och vilka delar som är på. Tidigare ändringar försvinner först. */
export function applySite(settings: SiteSettings): void {
  // Utan deep läggs en kopia in. Annars skrivs ändringarna in i själva sv och en, och standardtexten är borta.
  i18n.addResourceBundle('sv', 'translation', sv)
  i18n.addResourceBundle('en', 'translation', en)
  for (const [key, text] of Object.entries(settings.texts)) {
    if (text.sv) i18n.addResource('sv', 'translation', key, text.sv)
    if (text.en) i18n.addResource('en', 'translation', key, text.en)
  }
  setFeatures(settings.features)
  setLists(settings.lists)
  setSections(settings.sections)
  setSituation(settings.situation)
  setTheme(settings.theme)
  setFigure(settings.figure)
  setWeatherOn(settings.weather)
}

/**
 * Hämtar inställningarna innan sidan ritas första gången, så att standardtexten aldrig hinner synas först.
 * Med /?preview=1 används utkastet. Går det inte att hämta (inte inloggad) visas den publicerade sidan.
 * Kastar aldrig: svarar inte backend gäller standardtexterna.
 */
export async function loadSite(location: Pick<Location, 'pathname' | 'search'>): Promise<void> {
  const wantsPreview = location.pathname === '/' && new URLSearchParams(location.search).get('preview') === '1'
  // En gemensam tidsgräns, så att utkastet och reserven tillsammans aldrig tar längre tid än MAX_WAIT_MS.
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), MAX_WAIT_MS)
  try {
    const published = fetchJson<SiteSettings>('/api/site', abort.signal)
    const draft = wantsPreview ? fetchJson<SiteDraft>('/api/admin/site', abort.signal).catch(() => null) : null
    // Ett fel i den publicerade ska inte stoppa utkastet, och felet hanteras först när svaret behövs.
    published.catch(() => {})
    const found = await draft
    applySite(found ? found.settings : await published)
    preview = found && (found.hasDraft ? 'draft' : 'published')
  } catch {
    // Standardtexterna ligger redan i i18n, alla delar är på och temat är neutralt.
  } finally {
    clearTimeout(timer)
  }
}
