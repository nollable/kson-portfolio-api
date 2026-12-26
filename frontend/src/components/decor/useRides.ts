import { useCallback, useEffect, useState } from 'react'

export const FIRST_RIDE_MS = 2_500
export const NEXT_RIDE_MS = 60_000
/** När turen ska börja om på en gång, för att det den lämnade är borta. */
export const AGAIN_MS = 4_000

/**
 * När något ska åka förbi: en stund efter att sidan har öppnats och sedan ungefär en gång i minuten.
 * Efter turen emptyAfter kommer nästa redan om en liten stund.
 * Klockan går bara medan active är sant. done anropas när turen är klar.
 */
export function useRides(active: boolean, emptyAfter: number | null = null): { ride: number; riding: boolean; done: () => void } {
  const [ride, setRide] = useState(0)
  const [riding, setRiding] = useState(false)
  useEffect(() => {
    if (!active || riding) return
    const timer = window.setTimeout(() => {
      setRide((n) => n + 1)
      setRiding(true)
    }, ride === 0 ? FIRST_RIDE_MS : ride === emptyAfter ? AGAIN_MS : NEXT_RIDE_MS)
    return () => window.clearTimeout(timer)
  }, [active, riding, ride, emptyAfter])
  const done = useCallback(() => setRiding(false), [])
  return { ride, riding, done }
}
