// Given fil (fas 2): Konami-koden och en flagga som slår av sig själv. Ändra inte i tasks.
import { useEffect, useRef, useState } from 'react'
import { trackClick } from '../api/stats'

const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const EVENT = 'kson:konami'

/** Hur länge robotarmen syns. Animationen i index.css är 6 s. */
export const ROBOT_MS = 6300

/** Anropas av knappen i footern. Footern och kartan ligger i olika komponenter, därför ett window-event. */
export function triggerKonami(): void {
  // RobotArm scrollar själv till sig när den dyker upp.
  window.dispatchEvent(new Event(EVENT))
}

/** Kör onTrigger när någon skriver ↑↑↓↓←→←→BA på tangentbordet eller klickar på knappen i footern. enabled=false lyssnar inte alls. */
export function useKonami(onTrigger: () => void, enabled = true): void {
  const callback = useRef(onTrigger)
  useEffect(() => {
    callback.current = onTrigger
  })

  useEffect(() => {
    if (!enabled) return
    let index = 0
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (key === SEQUENCE[index]) index++
      else index = key === SEQUENCE[0] ? 1 : 0
      if (index === SEQUENCE.length) {
        index = 0
        trackClick('fun:robot:keys')
        callback.current()
      }
    }
    const onEvent = () => callback.current()
    window.addEventListener('keydown', onKey)
    window.addEventListener(EVENT, onEvent)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener(EVENT, onEvent)
    }
  }, [enabled])
}

/** [på, slåPå]. slåPå() sätter flaggan till true i ms millisekunder. Gör inget om den redan är på. */
export function useTimedFlag(ms: number): [boolean, () => void] {
  const [on, setOn] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const trigger = () => {
    if (on) return
    setOn(true)
    timer.current = window.setTimeout(() => setOn(false), ms)
  }

  return [on, trigger]
}
