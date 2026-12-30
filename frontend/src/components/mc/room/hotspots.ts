import type { MotorcycleCard } from '../../../api/types'
import { PICTURE, SPOTS, WALL_PLACES } from './measures'
import type { PlacedBike } from './spots'
import { shownAt, type Wall } from './wall'

/** En yta i rummet som leder till en hoj, i rummets pixlar. */
export interface Hotspot {
  /** Samma så länge ytan ligger kvar, även när tavlan bläddrar. */
  key: string
  bike: MotorcycleCard
  sold: boolean
  x: number
  y: number
  width: number
  height: number
}

/** Tavlan som bläddrar. Den står still medan man pekar på den. */
export const TURNING_PICTURE = `picture-${WALL_PLACES.length - 1}`

export function pictureHotspots(wall: Wall<MotorcycleCard>, turn: number): Hotspot[] {
  return wall.places.flatMap((place, i) => {
    const bike = shownAt(place, turn)
    if (!bike) return []
    return [{ key: `picture-${i}`, bike, sold: true, x: WALL_PLACES[i], y: 10, width: PICTURE.width, height: PICTURE.height + 4 }]
  })
}

/** De bakersta först, så att den närmaste hojen ligger överst där två ytor går omlott. */
export function bikeHotspots(placed: PlacedBike[]): Hotspot[] {
  return placed
    .map(({ bike, spot }) => ({ bike, place: SPOTS[spot] }))
    .sort((a, b) => a.place.y - b.place.y)
    .map(({ bike, place }) => (
      { key: bike.slug, bike, sold: false, x: place.x, y: place.y - 64 - place.lift, width: 120, height: 72 }
    ))
}
