// Given fil (fas 2): Konami-koden och en flagga som slår av sig själv. Ändra inte i tasks.
import { useEffect, useRef, useState } from 'react'

const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']
const EVENT = 'kson:konami'

/** Hur länge robotarmen syns. Animationen i index.css är 6 s. */
export const ROBOT_MS = 6300

/** Anropas av knappen i footern. Footern och kartan ligger i olika komponenter, därför ett window-event. */
export function triggerKonami(): void {
  // Knappen sitter i footern men roboten syns vid kartan högst upp: scrolla dit först.
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById('karta')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
  window.setTimeout(() => window.dispatchEvent(new Event(EVENT)), reduce ? 0 : 600)
}

/** Kör onTrigger när någon skriver ↑↑↓↓←→←→BA på tangentbordet eller klickar på knappen i footern. */
export function useKonami(onTrigger: () => void): void {
  const callback = useRef(onTrigger)
  useEffect(() => {
    callback.current = onTrigger
  })

  useEffect(() => {
    let index = 0
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      if (key === SEQUENCE[index]) index++
      else index = key === SEQUENCE[0] ? 1 : 0
      if (index === SEQUENCE.length) {
        index = 0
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
  }, [])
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
