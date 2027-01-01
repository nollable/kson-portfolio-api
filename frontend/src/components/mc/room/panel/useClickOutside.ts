import { useEffect } from 'react'

/** Klick på de här stänger inte: panelen själv, rutor ovanpå sidan, och allt som redan gör något annat. */
const KEEPS_OPEN = 'aside, dialog, .terminal-backdrop, [role="dialog"], [role="alertdialog"], a, button, input, select, textarea, label, summary'

const keepsOpen = (target: EventTarget | null): boolean => target instanceof Element && target.closest(KEEPS_OPEN) !== null

/** Stänger panelen när man klickar bredvid den, i rummet eller på sidan runt om. */
export function useClickOutside(enabled: boolean, close: () => void): void {
  useEffect(() => {
    if (!enabled) return
    /** Om trycket började på något som inte stänger, till exempel när man markerar text i panelen och släpper utanför. */
    let startedInside = false
    const onPointerDown = (event: PointerEvent) => { startedInside = keepsOpen(event.target) }
    const onClick = (event: MouseEvent) => {
      // detail är 2 för det andra klicket i ett dubbelklick, som kan ha öppnat panelen.
      if (event.defaultPrevented || event.detail > 1 || startedInside || keepsOpen(event.target)) return
      close()
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('click', onClick)
    }
  }, [enabled, close])
}
