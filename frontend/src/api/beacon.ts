import { ignoresOwnVisits } from './ownVisits'
import { isPreview } from '../site/site'

/** Adminsidorna och förhandsvisningen skickar aldrig något. */
function isAdminPage(): boolean {
  return window.location.pathname.startsWith('/admin')
}

/**
 * Skickar statistik till backend. sendBeacon hinner iväg även när sidan lämnas.
 * Fel sväljs: statistik får aldrig störa sidan.
 */
export function sendStats(path: string, data: object): void {
  if (isAdminPage() || isPreview() || ignoresOwnVisits()) return
  const body = JSON.stringify(data)
  try {
    if (navigator.sendBeacon?.(path, new Blob([body], { type: 'application/json' }))) return
  } catch {
    // Faller tillbaka på fetch nedan.
  }
  void fetch(path, {
    method: 'POST',
    body,
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
  }).catch(() => {})
}
