import { useEffect } from 'react'

/**
 * Tangenterna till ett spel. onKey svarar om spelet använde tangenten, och bara då rullar inte sidan.
 * inGame är om man står i spelet, och inte någon annanstans på sidan.
 */
export function useGameKeys(open: boolean, onKey: (key: string, inGame: boolean) => boolean): void {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('input, textarea, select, dialog, [role="dialog"]')) return
      // Mellanslag och Enter på en knapp trycker på knappen.
      if ((event.key === ' ' || event.key === 'Enter') && target?.closest('button, a')) return
      if (onKey(event.key, Boolean(target?.closest('[data-game]')))) event.preventDefault()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onKey])
}
