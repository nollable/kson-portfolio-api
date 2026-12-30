/** Var en hoj är: på sin plats, på väg ut, ute på vridplattan eller på väg in. */
export type RidePhase = 'home' | 'leaving' | 'out' | 'returning'

export interface Ride {
  phase: RidePhase
  /** Hur långt ut hojen har kommit, 0 på platsen och 1 på vridplattan. */
  progress: number
}

export const AT_HOME: Ride = { phase: 'home', progress: 0 }
const OUT: Ride = { phase: 'out', progress: 1 }

/** Så lång tid tar vägen ut, och lika lång tid in. Kameran i Room.css har samma tid. */
export const RIDE_SECONDS = 0.9

/**
 * Går seconds framåt. chosen är om hojen ska vara ute. Ändrar man sig på vägen vänder hojen där den är.
 * still: hojen flyttas direkt.
 */
export function advanceRide({ progress }: Ride, chosen: boolean, seconds: number, still: boolean): Ride {
  if (chosen) {
    const next = still ? 1 : progress + seconds / RIDE_SECONDS
    return next >= 1 ? OUT : { phase: 'leaving', progress: next }
  }
  const next = still ? 0 : progress - seconds / RIDE_SECONDS
  return next <= 0 ? AT_HOME : { phase: 'returning', progress: next }
}

export const isRolling = ({ phase }: Ride): boolean => phase === 'leaving' || phase === 'returning'
