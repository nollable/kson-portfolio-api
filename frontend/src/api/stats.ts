import i18n from '../i18n'
import { ApiError } from './client'
import { sendStats } from './beacon'
import type { AdminStats, GameStats, RecentVisit } from './types'
import { sessionId } from './session'

type EventKind = 'click' | 'pageview' | 'section'

/** Skickar en händelse till /api/events. */
function sendEvent(type: EventKind, target: string): void {
  sendStats('/api/events', { type, target, session: sessionId() })
}

// Sidvisningar och sektioner skickas en gång per sidladdning. Backend räknar ändå bara en gång per flik och dag,
// det här sparar anrop när man går fram och tillbaka (och StrictMode kör effekter två gånger i dev).
const sentOnce = new Set<string>()

function sendOnce(type: EventKind, target: string): void {
  const key = `${type}|${target}`
  if (sentOnce.has(key)) return
  sentOnce.add(key)
  sendEvent(type, target)
}

/**
 * Räknar ett klick. Backend räknar varje flik max en gång per knapp och dag, och bara knappar som står
 * i stats.click-targets i application.yaml.
 */
export function trackClick(target: string): void {
  sendEvent('click', target)
}

/** Räknar en sidvisning: page:home, page:projects:<slug>, page:mc eller page:mc:<slug>. */
export function trackPageView(target: string): void {
  sendOnce('pageview', target)
}

/** Räknar att en del av startsidan scrollats in i bild, efter sektionens id: section:kontakt. */
export function trackSection(id: string): void {
  sendOnce('section', `section:${id}`)
}

/**
 * GET mot /api/admin. Status 401 betyder att Cloudflare Access-inloggningen saknas eller har gått ut.
 * Utan inloggning svarar Access med en redirect till inloggningssidan. Den ska inte följas av fetch.
 */
async function adminGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { Accept: 'application/json' }, redirect: 'manual' })
  if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) {
    throw new ApiError(401, i18n.t('common.notSignedIn'))
  }
  if (!res.ok) {
    throw new ApiError(res.status, `${res.status} ${res.statusText} (${path})`)
  }
  return res.json() as Promise<T>
}

/** Statistiken för de senaste days dagarna, i dag inräknad. Backend tillåter max 90. */
export const getAdminStats = (days: number) => adminGet<AdminStats>(`/api/admin/stats?days=${days}`)

/** De senaste besöken, ett per flik och dag (utan flik-id: per IP och dag), nyast först. */
export const getRecentVisits = (limit: number) => adminGet<RecentVisit[]>(`/api/admin/stats/recent?limit=${limit}`)

/** Hur spelen har spelats de senaste days dagarna, i dag inräknad. */
export const getGameStats = (days: number) => adminGet<GameStats>(`/api/admin/stats/games?days=${days}`)
