import i18n from '../i18n'
import { ApiError } from './client'
import { ignoresOwnVisits } from './ownVisits'
import type { AdminStats, RecentVisit } from './types'
import { sessionId } from './session'
import { isPreview } from '../site/site'

type EventKind = 'click' | 'pageview' | 'section'

/** Adminsidorna och förhandsvisningen skickar aldrig något. */
function isAdminPage(): boolean {
  return window.location.pathname.startsWith('/admin')
}

/**
 * Skickar en händelse till /api/events. sendBeacon hinner iväg även när en länk lämnar sidan.
 * Fel sväljs: statistik får aldrig störa sidan.
 */
function sendEvent(type: EventKind, target: string): void {
  if (isAdminPage() || isPreview() || ignoresOwnVisits()) return
  const body = JSON.stringify({ type, target, session: sessionId() })
  try {
    if (navigator.sendBeacon?.('/api/events', new Blob([body], { type: 'application/json' }))) return
  } catch {
    // Faller tillbaka på fetch nedan.
  }
  void fetch('/api/events', {
    method: 'POST',
    body,
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
  }).catch(() => {})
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
