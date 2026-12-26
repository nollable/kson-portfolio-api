import { pixelArt, type PixelTile, pixelTile } from './pixels'
import { spread } from './groundArt'

/** Rutan är 120 x 120 pixlar i skala 3, alltså 360 px: lika stor som snöns, så att rörelserna i Decor.css passar. */
const SIZE = 120
const SCALE = 3

const FAR: [number, number][] = [
  [9, 6], [47, 14], [83, 3], [107, 25], [26, 31], [65, 39], [95, 50], [5, 57], [40, 62], [76, 71], [112, 80],
  [20, 86], [55, 92], [90, 101], [34, 110], [69, 114],
]
const NEAR: [number, number][] = [
  [12, 10], [58, 4], [96, 18], [34, 36], [78, 44], [4, 62], [52, 70], [104, 74], [24, 94], [84, 102],
  [36, 8], [76, 20], [14, 48], [98, 48], [66, 90], [44, 112],
]

/** Bilderna turas om att ligga på platserna. */
function falling(colors: Record<string, string>[], shapes: string[][], places: [number, number][]): PixelTile {
  const arts = colors.flatMap((palette) => shapes.map((shape) => pixelArt(shape, palette)))
  return pixelTile(SIZE, SIZE, arts.flatMap((art, i) => spread(art, places.filter((_, at) => at % arts.length === i))), SCALE)
}

export const PETAL_COLORS = [{ p: '#ffc4dc', d: '#f29bbd' }, { p: '#ffe3ee', d: '#ffc4dc' }]
export const PETALS_FAR = falling(PETAL_COLORS, [['pp'], ['p.', 'pp']], FAR)
export const PETALS_NEAR = falling(PETAL_COLORS, [['.pp', 'ppd'], ['pp.', '.pd', '..p']], NEAR)

export const LEAF_COLORS = [{ l: '#e0702f', d: '#9c4218' }, { l: '#f0b13f', d: '#a8701c' }, { l: '#c8442f', d: '#7f2418' }]
export const LEAVES_FAR = falling(LEAF_COLORS, [['.l', 'll'], ['ll', 'l.']], FAR)
export const LEAVES_NEAR = falling(LEAF_COLORS, [
  ['..l..', 'l.l.l', 'lldll', '.ldl.', '..d..'],
  ['...ll', '.llll', 'lldl.', '.dl..', 'd....'],
], NEAR)
