import type { GarageItem, MotorcycleCard, SectionId } from '../../../api/types'
import { PICTURE, SPOTS, WALL_PLACES } from './measures'
import { BENCH, CONES, SNAKE } from './panel/selection'
import type { PlacedBike } from './spots'
import { shownAt, type Wall } from './wall'

/** Det som händer direkt i rummet, utan att något öppnas. */
export type RoomAction = 'music' | 'pool' | 'terminal' | 'cat' | 'cone'
/** Namnet på en yta som inte är en hoj. */
export type HotspotText =
  | 'panel.bench' | 'game.cones.tv' | 'game.cones.title' | 'game.snake.title' | 'room.speaker' | 'room.pool' | 'room.computer' | 'room.rack'
  | 'extras.cat' | 'garage.free.status'

/** En yta i rummet som går att välja, i rummets pixlar. */
interface Area {
  /** Samma så länge ytan ligger kvar, även när tavlan bläddrar. */
  key: string
  x: number
  y: number
  width: number
  height: number
  /** Så lång tid tar det för ytan att flytta sig hit, om den rör sig. */
  seconds?: number
}

/** target hamnar i adressen: hojens slug, eller ett namn ur panel/selection.ts. */
export type LinkSpot = Area & { target: string; name: MotorcycleCard | HotspotText }
export type ActionSpot = Area & { action: RoomAction; name: HotspotText }
/** Till en annan sida på kson.nu. */
export type PageSpot = Area & { to: string; name: HotspotText }
export type Hotspot = LinkSpot | ActionSpot | PageSpot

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

/** Sektionen på startsidan. */
const HOMELAB = 'homelab' satisfies SectionId

const MANCAVE_SPOTS: { item: GarageItem; spot: Hotspot }[] = [
  { item: 'speakers', spot: { key: 'speaker-left', action: 'music', name: 'room.speaker', x: 812, y: 96, width: 26, height: 58 } },
  { item: 'sofa', spot: { key: 'tv', target: CONES, name: 'game.cones.tv', x: 860, y: 36, width: 120, height: 72 } },
  { item: 'speakers', spot: { key: 'speaker-right', action: 'music', name: 'room.speaker', x: 1002, y: 96, width: 26, height: 58 } },
  { item: 'arcade', spot: { key: 'arcade-red', target: SNAKE, name: 'game.snake.title', x: 1042, y: 96, width: 42, height: 66 } },
  { item: 'arcade', spot: { key: 'arcade-blue', target: CONES, name: 'game.cones.title', x: 1086, y: 96, width: 42, height: 66 } },
  { item: 'rack', spot: { key: 'rack', to: `/#${HOMELAB}`, name: 'room.rack', x: 750, y: 98, width: 44, height: 54 } },
  { item: 'pool', spot: { key: 'pool', action: 'pool', name: 'room.pool', x: 762, y: 320, width: 144, height: 78 } },
  { item: 'desk', spot: { key: 'computer', action: 'terminal', name: 'room.computer', x: 990, y: 298, width: 146, height: 112 } },
]

/** Det som finns på resten av sajten. Båda går att stänga av i admin. */
export interface Elsewhere {
  terminal: boolean
  homelab: boolean
}

/** Det som går att klicka på i mancaven, av prylarna som är på. Leder prylen ingenstans går den inte att klicka på. */
export const mancaveHotspots = (has: (item: GarageItem) => boolean, elsewhere: Elsewhere): Hotspot[] =>
  MANCAVE_SPOTS
    .filter(({ item }) => has(item) && (item !== 'desk' || elsewhere.terminal) && (item !== 'rack' || elsewhere.homelab))
    .map(({ spot }) => spot)
