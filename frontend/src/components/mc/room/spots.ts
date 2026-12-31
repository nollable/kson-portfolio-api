import type { GarageSpot, MotorcycleCard } from '../../../api/types'
import { FLOOR_SPOTS, SOLD_SPOTS, type SpotPlace, SPOTS } from './measures'

/** En hoj och var den står. */
export interface StandingBike {
  bike: MotorcycleCard
  place: SpotPlace
}

export interface PlacedBike extends StandingBike {
  spot: GarageSpot
}

export interface Floor {
  placed: PlacedBike[]
  /** Platserna på golvet som ingen står på. */
  free: GarageSpot[]
  /** Hojarna som inte får plats i rummet. De visas bara i listan under garaget. */
  outside: MotorcycleCard[]
}

/**
 * Ställer hojarna på sina platser. Den som saknar plats, eller vars plats redan är tagen, hamnar i outside.
 * Ingen flyttas till en annan plats: var hojarna står bestäms i admin.
 */
export function placeBikes(bikes: MotorcycleCard[]): Floor {
  const taken = new Map<GarageSpot, MotorcycleCard>()
  const outside: MotorcycleCard[] = []
  for (const bike of bikes) {
    if (bike.garageSpot && !taken.has(bike.garageSpot)) taken.set(bike.garageSpot, bike)
    else outside.push(bike)
  }
  return {
    placed: [...taken].map(([spot, bike]) => ({ bike, spot, place: SPOTS[spot] })),
    free: FLOOR_SPOTS.filter((spot) => !taken.has(spot)),
    outside,
  }
}

/** Ställer de sålda i skuggan, i den ordning de kommer. De som inte får plats visas bara i listan under garaget. */
export const placeSold = (sold: MotorcycleCard[]): StandingBike[] =>
  sold.slice(0, SOLD_SPOTS.length).map((bike, i) => ({ bike, place: SOLD_SPOTS[i] }))
