import type { GarageSpot } from '../../../api/types'

/** Hela rummet, i rummets egna pixlar. Garaget är till vänster och mancaven till höger. */
export const ROOM = { width: 1140, height: 420 }
/** Så mycket av bredden syns på en dator. Resten når man med knapparna. Samma tal i Room.css. */
export const VIEW_WIDTH = 720
/** Här möter väggen golvet. */
export const FLOOR_Y = 132
/** Här börjar mancaven, längst ner i bild. Skarven lutar lite åt höger uppåt. */
export const MANCAVE_X = 716

export interface SpotPlace {
  x: number
  /** Golvet under däcken. */
  y: number
  /** 1 tittar åt höger, -1 åt vänster. */
  facing: 1 | -1
  /** Så högt över golvet hojen står. */
  lift: number
}

export const SPOTS: Record<GarageSpot, SpotPlace> = {
  LEFT_1: { x: 30, y: 214, facing: 1, lift: 0 },
  LEFT_2: { x: 30, y: 298, facing: 1, lift: 0 },
  LEFT_3: { x: 30, y: 382, facing: 1, lift: 0 },
  RIGHT_1: { x: 566, y: 214, facing: -1, lift: 0 },
  RIGHT_2: { x: 566, y: 298, facing: -1, lift: 0 },
  RIGHT_3: { x: 566, y: 382, facing: -1, lift: 0 },
  LIFT: { x: 206, y: 226, facing: 1, lift: 14 },
}

/** Platserna med målade linjer. Lyften står för sig. */
export const FLOOR_SPOTS = ['LEFT_1', 'LEFT_2', 'LEFT_3', 'RIGHT_1', 'RIGHT_2', 'RIGHT_3'] as const satisfies GarageSpot[]

/** Vänsterkanten på väggens fem platser, i den ordning de fylls. Den sista delas med el-mountainbiken. */
export const WALL_PLACES = [12, 146, 584, 1002, 734] as const
export const PICTURE = { y: 12, width: 128, height: 74 }

/** Mitten av vridplattan. */
export const TURNTABLE = { x: 362, y: 364 }

/** Dit knapparna flyttar kameran, som mitten av det man ser. */
export const ZONES = { left: 90, workshop: 360, right: 630, mancave: 935 }
export type Zone = keyof typeof ZONES
