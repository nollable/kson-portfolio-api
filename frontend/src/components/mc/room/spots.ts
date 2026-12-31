import type { GarageSpot, MotorcycleCard } from '../../../api/types'
import { FLOOR_SPOTS } from './measures'

export interface PlacedBike {
  bike: MotorcycleCard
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
    placed: [...taken].map(([spot, bike]) => ({ bike, spot })),
    free: FLOOR_SPOTS.filter((spot) => !taken.has(spot)),
    outside,
  }
}
