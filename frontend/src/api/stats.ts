import { ApiError } from './client'
import type { AdminStats } from './types'

/**
 * Räknar ett klick. Backend räknar varje besökare max en gång per knapp och dag, och bara knappar som står
 * i stats.click-targets i application.yaml. sendBeacon hinner iväg även när länken lämnar sidan.
 * Fel sväljs: statistik får aldrig störa en knapp.
 */
export function trackClick(target: string): void {
  const body = JSON.stringify({ target })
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

/** Status 401 betyder att Cloudflare Access-inloggningen saknas eller har gått ut. */
export async function getAdminStats(days: number): Promise<AdminStats> {
  const path = `/api/admin/stats?days=${days}`
  // Utan inloggning svarar Access med en redirect till inloggningssidan. Den ska inte följas av fetch.
  const res = await fetch(path, { headers: { Accept: 'application/json' }, redirect: 'manual' })
  if (res.type === 'opaqueredirect' || res.status === 401 || res.status === 403) {
    throw new ApiError(401, 'Inte inloggad')
  }
  if (!res.ok) {
    throw new ApiError(res.status, `${res.status} ${res.statusText} (${path})`)
  }
  return res.json() as Promise<AdminStats>
}
