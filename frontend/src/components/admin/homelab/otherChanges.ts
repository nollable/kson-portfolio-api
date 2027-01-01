// Om utkastet har annat än homelabbens utseende som skiljer sig från det publicerade.
import type { SiteSettings, SituationType } from '../../../api/types'

const PARTS = ['texts', 'lists', 'sections', 'situation', 'theme', 'figure', 'weather', 'features', 'garage'] as const
export type Part = (typeof PARTS)[number]

/** Samma värde oavsett ordningen på nycklarna, och tomt är samma sak som borta. */
function stable(value: unknown): string {
  const clean = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(clean)
    if (v === null || typeof v !== 'object') return v ?? undefined
    const entries = Object.entries(v).map(([k, x]) => [k, clean(x)] as const).filter(([, x]) => x !== undefined)
    return entries.length ? Object.fromEntries(entries.sort(([a], [b]) => a.localeCompare(b))) : undefined
  }
  return JSON.stringify(clean(value)) ?? ''
}

const visible = (settings: SiteSettings, id: string) => settings.sections?.some((s) => s.id === id && s.visible) ?? true

/** Situationen som den gäller en dag, som Situation.on i backend. */
function situationOn(situation: SiteSettings['situation'], today: string): SiteSettings['situation'] {
  if (!situation?.until || today <= situation.until) return situation
  return { type: situation.then ?? 'JOB_SEEKING', until: null, then: null, custom: situation.custom }
}

/** Om besökarna får den texten, som PublicSettings.isShown i backend. */
function shown(settings: SiteSettings, situation: SiteSettings['situation'], key: string): boolean {
  const [area, name] = key.split('.')
  const chosen = (type: string) => situation?.type === type || (!!situation?.until && (situation.then ?? 'JOB_SEEKING') === type)
  switch (area) {
    case 'hero': return visible(settings, 'hero') && (key !== 'hero.projects' || visible(settings, 'projekt'))
    case 'about':
    case 'contact': return visible(settings, 'om')
    case 'situation': return visible(settings, 'om') && chosen(name as SituationType)
    case 'mc': return settings.features?.mc !== false
    default: return false
  }
}

/**
 * Det publika svaret döljer en del av det som är sparat (PublicSettings i backend). Utkastet döljs på samma sätt
 * innan de jämförs, annars ser det gömda ut som ändringar.
 */
function publicView(settings: SiteSettings, today: string): SiteSettings {
  const situation = situationOn(settings.situation, today)
  const about = visible(settings, 'om')
  return {
    ...settings,
    texts: Object.fromEntries(Object.entries(settings.texts ?? {}).filter(([key]) => shown(settings, situation, key))),
    lists: about ? settings.lists : undefined,
    situation: situation && { ...situation, custom: about || visible(settings, 'hero') ? situation.custom : null },
  }
}

const differences = (a: SiteSettings, b: SiteSettings): Part[] => PARTS.filter((part) => stable(a[part]) !== stable(b[part]))

export interface OtherChanges {
  parts: Part[]
  /** Det dolda gick inte att jämföra, så det kan ha ändringar som inte står i parts. */
  hidden: boolean
}

/**
 * Vad utkastet har utöver homelabbens utseende.
 *
 * @param full   hela det publicerade, med det dolda. Finns bara när utkastet har börjat här
 * @param shown  det publika svaret, som saknar det dolda
 * @param today  dagens datum i svensk tid, "YYYY-MM-DD"
 */
export function otherChanges(draft: SiteSettings, full: SiteSettings | null, shown: SiteSettings, today: string): OtherChanges {
  if (full) return { parts: differences(draft, full), hidden: false }
  return { parts: differences(publicView(draft, today), publicView(shown, today)), hidden: true }
}

export const swedishDay = (now: Date): string => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(now)
