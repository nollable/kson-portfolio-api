import type { GarageItem, MotorcycleCard } from '../../../api/types'
import { PICTURE, SPOTS, WALL_PLACES } from './measures'
import { BENCH, CONES, SNAKE } from './panel/selection'
import type { PlacedBike } from './spots'
import { shownAt, type Wall } from './wall'

/** Det som händer direkt i rummet, utan att något öppnas. */
export type RoomAction = 'music' | 'pool'
/** Namnet på en yta som inte är en hoj. */
export type HotspotText = 'panel.bench' | 'game.cones.tv' | 'game.cones.title' | 'game.snake.title' | 'room.speaker' | 'room.pool'

/** En yta i rummet som går att välja, i rummets pixlar. */
interface Area {
  /** Samma så länge ytan ligger kvar, även när tavlan bläddrar. */
  key: string
  x: number
  y: number
  width: number
  height: number
}

/** target hamnar i adressen: hojens slug, eller ett namn ur panel/selection.ts. */
export type LinkSpot = Area & { target: string; name: MotorcycleCard | HotspotText }
export type ActionSpot = Area & { action: RoomAction; name: HotspotText }
export type Hotspot = LinkSpot | ActionSpot

/** Tavlan som bläddrar. Den står still medan man pekar på den. */
export const TURNING_PICTURE = `picture-${WALL_PLACES.length - 1}`

export function pictureHotspots(wall: Wall<MotorcycleCard>, turn: number): LinkSpot[] {
  return wall.places.flatMap((place, i) => {
    const bike = shownAt(place, turn)
    if (!bike) return []
    return [{ key: `picture-${i}`, target: bike.slug, name: bike, x: WALL_PLACES[i], y: 10, width: PICTURE.width, height: PICTURE.height + 4 }]
  })
}

export const BENCH_HOTSPOT: LinkSpot = { key: BENCH, target: BENCH, name: 'panel.bench', x: 288, y: 84, width: 146, height: 76 }

/** De bakersta först, så att den närmaste hojen ligger överst där två ytor går omlott. */
export function bikeHotspots(placed: PlacedBike[]): LinkSpot[] {
  return placed
    .map(({ bike, spot }) => ({ bike, place: SPOTS[spot] }))
    .sort((a, b) => a.place.y - b.place.y)
    .map(({ bike, place }) => (
      { key: bike.slug, target: bike.slug, name: bike, x: place.x, y: place.y - 64 - place.lift, width: 120, height: 72 }
    ))
}

const MANCAVE_SPOTS: { item: GarageItem; spot: Hotspot }[] = [
  { item: 'speakers', spot: { key: 'speaker-left', action: 'music', name: 'room.speaker', x: 812, y: 96, width: 26, height: 58 } },
  { item: 'sofa', spot: { key: 'tv', target: CONES, name: 'game.cones.tv', x: 860, y: 36, width: 120, height: 72 } },
  { item: 'speakers', spot: { key: 'speaker-right', action: 'music', name: 'room.speaker', x: 1002, y: 96, width: 26, height: 58 } },
  { item: 'arcade', spot: { key: 'arcade-red', target: SNAKE, name: 'game.snake.title', x: 1042, y: 96, width: 42, height: 66 } },
  { item: 'arcade', spot: { key: 'arcade-blue', target: CONES, name: 'game.cones.title', x: 1086, y: 96, width: 42, height: 66 } },
  { item: 'pool', spot: { key: 'pool', action: 'pool', name: 'room.pool', x: 762, y: 320, width: 144, height: 78 } },
]

/** Det som går att klicka på i mancaven, av prylarna som är på. */
export const mancaveHotspots = (has: (item: GarageItem) => boolean): Hotspot[] =>
  MANCAVE_SPOTS.filter(({ item }) => has(item)).map(({ spot }) => spot)
