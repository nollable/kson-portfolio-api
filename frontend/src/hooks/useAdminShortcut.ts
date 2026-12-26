import { useEffect } from 'react'
import { hasUnsavedChanges } from './useUnsavedChanges'

const WORD = 'admin'

/** Sätts på punkten i hero-rubriken. */
export const ADMIN_DOT = { 'data-admin-dot': '' }

/** Säger till när ordet har skrivits, bokstav för bokstav. Andra tangenter börjar om. */
export function createWordListener(word: string): (key: string) => boolean {
  let typed = ''
  return (key) => {
    if (key === 'Shift' || key === 'CapsLock') return false
    typed = key.length === 1 ? (typed + key.toLowerCase()).slice(-word.length) : ''
    if (typed !== word) return false
    typed = ''
    return true
  }
}

const isTextField = (element: Element) =>
  element.matches('input, textarea, select') || (element instanceof HTMLElement && element.isContentEditable)

/** Så länge tonar startsidan ner. Samma tid som --leave i index.css. */
export const LEAVE_MS = 250
/** Kommer admin aldrig, till exempel för att man stoppade laddningen, ska sidan synas igen. */
const GIVE_UP_MS = 10_000

const LEAVING = 'data-leaving'

/** Tonar ner sidan och laddar sedan admin. Från admin, eller när webbläsaren kommer att fråga om osparad text, tonas inget. */
function openAdmin(): void {
  const root = document.documentElement
  if (root.hasAttribute(LEAVING)) return
  const go = () => window.location.assign('/admin')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (still || hasUnsavedChanges() || window.location.pathname.startsWith('/admin')) return go()
  root.setAttribute(LEAVING, '')
  window.setTimeout(go, LEAVE_MS)
  window.setTimeout(showAgain, GIVE_UP_MS)
}

const showAgain = () => document.documentElement.removeAttribute(LEAVING)

/**
 * Två genvägar till /admin: skriv "admin", eller klicka på punkten i hero-rubriken. De är ingen säkerhet.
 * Låset är Cloudflare Access, och sidan laddas om på riktigt så att inloggningen kan visas.
 */
export function useAdminShortcut(): void {
  useEffect(() => {
    const typed = createWordListener(WORD)
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.target instanceof Element && isTextField(e.target)) return
      if (typed(e.key)) openAdmin()
    }
    // Lyssnar här och inte på punkten. En egen onClick där får skärmläsare att säga "klickbar" mitt i rubriken.
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('[data-admin-dot]')) openAdmin()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    // Bakåtknappen kan visa sidan precis som den lämnades, alltså nedtonad.
    window.addEventListener('pageshow', showAgain)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
      window.removeEventListener('pageshow', showAgain)
    }
  }, [])
}
