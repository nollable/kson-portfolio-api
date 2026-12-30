import type { RoomBike } from './bikes'

/** Det som rör sig mjukt mellan två bildrutor. */
export interface Animation {
  /** Sekunder sedan rummet öppnades. */
  time: number
  /** Taklampan, 0 till 1. */
  power: number
  /** Strålkastarna, 0 till 1 per slug. */
  headlights: Map<string, number>
}

export interface Wanted {
  lampOn: boolean
  /** Hojen man pekar på. Den tänder sitt ljus även när taklampan lyser. */
  highlighted: string | null
}

export const startAnimation = (): Animation => ({ time: 0, power: 0, headlights: new Map() })

/** Lysrören blinkar till två gånger när rummet öppnas. Fler än så är jobbigt för ögonen. */
const flickers = (time: number): boolean => time < 0.1 || (time > 0.2 && time < 0.3)

const approach = (from: number, to: number, step: number): number =>
  from < to ? Math.min(to, from + step) : Math.max(to, from - step)

/** Om hojens strålkastare ska lysa. En hoj utan lampa är alltid mörk. */
export const wantsHeadlight = ({ slug, lamp }: RoomBike, { lampOn, highlighted }: Wanted): boolean =>
  lamp !== null && (!lampOn || highlighted === slug)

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
  return { time, power, headlights }
}

/** Om något håller på att tändas eller släckas. */
export const isMoving = ({ power, headlights }: Animation): boolean =>
  [power, ...headlights.values()].some((level) => level > 0 && level < 1)
