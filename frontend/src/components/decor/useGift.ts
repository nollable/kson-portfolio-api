import { type FocusEvent, type KeyboardEvent, type MouseEvent, useEffect, useRef, useState } from 'react'

/** Så länge ligger ett öppnat paket kvar när CV:t har stängts. */
export const GONE_MS = 3_000

/** Var paketet ligger. Utan left ligger det längst till höger. */
interface Gift {
  id: string
  left?: string
}

/**
 * Paketet i julens slinga. Det ligger kvar tills någon öppnar det. Sedan försvinner det en stund efter att CV:t har
 * stängts, och nästa tur har med sig ett nytt. Med still ligger samma paket framme hela tiden.
 */
export function useGift({ cvOpen, inView, still }: { cvOpen: boolean; inView: boolean; still: boolean }) {
  /** Paketet som ramlade när någon klickade på släden. */
  const [dropped, setDropped] = useState<Gift | null>(null)
  const [drops, setDrops] = useState(0)
  /** Turen då det senaste paketet försvann. Nästa tur tappar ett nytt av sig själv. */
  const [emptySince, setEmptySince] = useState(0)
  const [opened, setOpened] = useState(false)
  const [leaving, setLeaving] = useState(false)
  /** Paketet har fokus från tangentbordet. Försvinner det då tappar man bort sig på sidan. */
  const [held, setHeld] = useState(false)
  const byKeyboard = useRef(false)

  const waitsForSomeone = !opened || cvOpen || held || still
  useEffect(() => {
    if (waitsForSomeone || !inView) return
    const timer = window.setTimeout(() => setLeaving(true), GONE_MS)
    return () => window.clearTimeout(timer)
  }, [waitsForSomeone, inView])

  const reset = () => {
    setOpened(false)
    setLeaving(false)
    setHeld(false)
  }

  return {
    opened,
    leaving: leaving && !waitsForSomeone,
    /** Turen som inte lämnade något paket efter sig, eller null när det ligger ett framme. */
    emptyAfter: dropped ? null : emptySince,
    giftOn: (ride: number): Gift | null => dropped ?? (still || ride > emptySince ? { id: `ride-${emptySince}` } : null),
    dropAt: (left: string) => {
      setDropped({ id: `drop-${drops}`, left })
      setDrops(drops + 1)
      reset()
    },
    remove: (ride: number) => {
      setDropped(null)
      setEmptySince(ride)
      reset()
    },
    /** Klick från tangentbord och skärmläsare har detail 0. */
    open: (e: MouseEvent) => {
      byKeyboard.current = e.detail === 0
      setOpened(true)
      setLeaving(false)
    },
    focusProps: {
      // När CV:t stängs flyttar webbläsaren tillbaka fokus hit, även för den som klickade med musen.
      onFocus: () => setHeld(byKeyboard.current),
      // Tab hit. Esc räknas inte: den stänger CV:t också för den som använder mus.
      onKeyUp: (e: KeyboardEvent) => { if (e.key !== 'Escape') setHeld(true) },
      onBlur: (e: FocusEvent) => {
        // Byter man fönster kommer blur, men fokus är kvar här när man kommer tillbaka.
        if (document.activeElement === e.currentTarget) return
        setHeld(false)
      },
    },
  }
}
