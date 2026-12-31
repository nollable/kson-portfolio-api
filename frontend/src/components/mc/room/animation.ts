import type { RoomBike } from './bikes'
import { hitPool, isPoolRolling, type Pool, rackedPool, rollPool, settledPool } from './games/pool'
import { isInTheShade } from './measures'
import { rideSeconds } from './ride/path'
import { advanceRide, AT_HOME, isRolling, type Ride, RIDE_SECONDS } from './ride/ride'
import { type Period, updatePeriod } from './sound/particles'

/** Det som rör sig mjukt mellan två bildrutor. */
export interface Animation {
  /** Sekunder sedan rummet öppnades. */
  time: number
  /** Taklampan, 0 till 1. */
  power: number
  /** Strålkastarna, 0 till 1 per slug. */
  headlights: Map<string, number>
  /** Var hojarna är på vägen till och från vridplattan, per slug. */
  rides: Map<string, Ride>
  /** När motorn gick senast, och i vilken hoj. */
  engine: (Period & { slug: string }) | null
  /** När musiken spelade senast. */
  music: Period | null
  pool: Pool
  /** Så många klick på biljardbordet som är gjorda. */
  shots: number
}

export interface Wanted {
  lampOn: boolean
  /** Hojen man pekar på. Den tänder sitt ljus även när taklampan lyser. */
  highlighted: string | null
  /** Hojen som ska vara ute på vridplattan. Den har alltid ljuset på. */
  chosen: string | null
  /** Om motorn går i den valda hojen. */
  engineOn: boolean
  musicOn: boolean
  /** Räknas upp för varje klick på biljardbordet. */
  shots: number
}

export const startAnimation = (): Animation => ({
  time: 0, power: 0, headlights: new Map(), rides: new Map(), engine: null, music: null, pool: rackedPool(), shots: 0,
})

/** Lysrören blinkar till två gånger när rummet öppnas. Fler än så är jobbigt för ögonen. */
const flickers = (time: number): boolean => time < 0.1 || (time > 0.2 && time < 0.3)

const approach = (from: number, to: number, step: number): number =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step)

/** Om hojens strålkastare ska lysa. En hoj utan lampa är alltid mörk, och de sålda lyser bara när man pekar på dem. */
export const wantsHeadlight = (
  { slug, lamp, place }: RoomBike, { lampOn, highlighted, chosen }: Pick<Wanted, 'lampOn' | 'highlighted' | 'chosen'>,
): boolean =>
  lamp !== null && ((!lampOn && !isInTheShade(place)) || highlighted === slug || chosen === slug)

function advanceEngine(before: Animation['engine'], { engineOn, chosen }: Wanted, time: number): Animation['engine'] {
  const slug = engineOn && chosen !== null ? chosen : before?.slug
  if (slug === undefined) return null
  const period = updatePeriod(before?.slug === slug ? before : null, engineOn && chosen !== null, time)
  return period && { ...period, slug }
}

/** Stöten går olika varje gång, men inte mycket. */
const aimOf = (shot: number): number => ((shot * 0.618) % 1) * 2 - 1

function advancePool(before: Animation, shots: number, seconds: number, still: boolean): Pool {
  const pool = shots === before.shots ? before.pool : hitPool(before.pool, aimOf(shots))
  return still ? settledPool(pool) : rollPool(pool, seconds)
}

/** Går seconds framåt. still: allt hamnar direkt där det ska, och tiden står stilla. */
export function step(before: Animation, wanted: Wanted, bikes: RoomBike[], seconds: number, still: boolean): Animation {
  const time = still ? before.time : before.time + seconds
  const target = wanted.lampOn ? 1 : 0
  let power = still ? target : approach(before.power, target, seconds * 5)
  if (!still && wanted.lampOn && flickers(time)) power = 0.15
  const headlights = new Map(bikes.map((bike) => {
    const to = wantsHeadlight(bike, wanted) ? 1 : 0
    const from = before.headlights.get(bike.slug) ?? 0
    return [bike.slug, still ? to : approach(from, to, seconds * 6)]
  }))
  const rides = new Map(bikes.map(({ slug, place }) => (
    [slug, advanceRide(before.rides.get(slug) ?? AT_HOME, wanted.chosen === slug, seconds * (RIDE_SECONDS / rideSeconds(place)), still)]
  )))
  return {
    time, power, headlights, rides,
    engine: advanceEngine(before.engine, wanted, time),
    music: updatePeriod(before.music, wanted.musicOn, time),
    pool: advancePool(before, wanted.shots, seconds, still),
    shots: wanted.shots,
  }
}

/** Om något håller på att tändas, släckas eller rulla. */
export const isMoving = ({ power, headlights, rides, pool }: Animation): boolean =>
  [power, ...headlights.values()].some((level) => level > 0 && level < 1) || [...rides.values()].some(isRolling) || isPoolRolling(pool)
