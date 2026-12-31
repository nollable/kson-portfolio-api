import type { AdminMotorcycle, GarageSpot } from '../../../../api/types'

/** Slugen på hojen på varje plats. Platser som saknas är lediga. */
export type Spots = Partial<Record<GarageSpot, string>>

/** Platserna som i rummet: längst in överst. null är vridplattan, där ingen hoj står. */
export const FLOOR = [
  ['LEFT_1', 'LIFT', 'RIGHT_1'],
  ['LEFT_2', null, 'RIGHT_2'],
  ['LEFT_3', null, 'RIGHT_3'],
] as const satisfies (GarageSpot | null)[][]

export const spotsOf = (bikes: AdminMotorcycle[]): Spots =>
  Object.fromEntries(bikes.flatMap(({ garageSpot, slug, status }) => (garageSpot && status !== 'SOLD' ? [[garageSpot, slug]] : [])))

/** Hojarna med platserna i spots. */
export const withSpots = (bikes: AdminMotorcycle[], spots: Spots): AdminMotorcycle[] => {
  const places = new Map(Object.entries(spots).map(([spot, slug]) => [slug, spot as GarageSpot]))
  return bikes.map((bike) => ({ ...bike, garageSpot: places.get(bike.slug) ?? null }))
}

/** Golvet när hojen ställs på en plats, eller tas bort från golvet med null. Den som stod där får hojens gamla plats. */
export function put(spots: Spots, slug: string, to: GarageSpot | null): Spots {
  const entries = Object.entries(spots) as [GarageSpot, string][]
  const from = entries.find(([, other]) => other === slug)?.[0]
  const other = to && spots[to]
  const after: Spots = Object.fromEntries(entries.filter(([spot]) => spot !== from && spot !== to))
  if (from && other && other !== slug) after[from] = other
  if (to) after[to] = slug
  return after
}

const STEPS: Record<string, [row: number, column: number]> = {
  ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
}

/** Platsen åt det håll piltangenten pekar, förbi vridplattan. null vid kanten och för andra tangenter. */
export function nextSpot(spot: GarageSpot, key: string): GarageSpot | null {
  const step = STEPS[key]
  if (!step) return null
  let row = FLOOR.findIndex((spots) => spots.some((other) => other === spot))
  let column = FLOOR[row].findIndex((other) => other === spot)
  do {
    row += step[0]
    column += step[1]
  } while (FLOOR[row]?.[column] === null)
  return FLOOR[row]?.[column] ?? null
}
