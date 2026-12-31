import type { GarageSpot } from '../../../api/types'

/**
 * Hela rummet, i rummets egna pixlar. Längst till vänster står de sålda hojarna i skuggan, sedan kommer resten av garaget
 * och till höger mancaven. x räknas från det upplysta garagets vänsterkant, så skuggan ligger på minus.
 */
export const ROOM = { left: -330, right: 1140, width: 1470, height: 420 }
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

/** De sålda hojarnas platser, i den ordning de fylls: först raden närmast ljuset. */
export const SOLD_SPOTS: readonly SpotPlace[] = [-152, -308].flatMap((x) => (
  [214, 298, 382].map((y) => ({ x, y, facing: 1 as const, lift: 0 }))
))

/** Om platsen är bland de sålda, till vänster om det upplysta garaget. */
export const isInTheShade = ({ x }: SpotPlace): boolean => x < 0

/** Där el-mountainbiken hänger på väggen i mancaven. */
export const BICYCLE_X = 734

/** Mitten av vridplattan. */
export const TURNTABLE = { x: 362, y: 364 }

/** Dit knapparna flyttar kameran, som mitten av det man ser. */
export const ZONES = { sold: -165, left: 90, workshop: 360, right: 630, mancave: 935 }
export type Zone = keyof typeof ZONES
