import { useEffect } from 'react'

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

/**
 * Två genvägar till /admin: skriv "admin", eller klicka på punkten i hero-rubriken. De är ingen säkerhet.
 * Låset är Cloudflare Access, och sidan laddas om på riktigt så att inloggningen kan visas.
 */
export function useAdminShortcut(): void {
  useEffect(() => {
    const open = () => window.location.assign('/admin')
    const typed = createWordListener(WORD)
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.target instanceof Element && isTextField(e.target)) return
      if (typed(e.key)) open()
    }
    // Lyssnar här och inte på punkten. En egen onClick där får skärmläsare att säga "klickbar" mitt i rubriken.
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('[data-admin-dot]')) open()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onClick)
    }
  }, [])
}
