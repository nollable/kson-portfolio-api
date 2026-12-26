import { type Piece, pixelArt, type PixelTile, pixelTile } from './pixels'

const BLADES = [
  '.g......g.....g.......g....g....',
  '.g..g...gg..g.g..g.g..g..g.g..g.',
  'ggg.gg.ggggggggg.gggg.gg.ggggggg',
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
]

/** Hur brett gräset är innan det börjar om. Sakerna i det ska få plats här. */
export const GROUND_WIDTH = 96

/** Gräs längs hela botten, med saker som står i det. */
export function grass(light: string, dark: string, height: number, things: Piece[] = []): PixelTile {
  const blades = pixelArt(BLADES, { g: light, G: dark })
  const row = [0, 32, 64].map((x) => ({ art: blades, x, y: height - BLADES.length }))
  return pixelTile(GROUND_WIDTH, height, [...things, ...row])
}

/** En rund blomma på en stjälk, 5 x 8 pixlar. */
export const flower = (petal: string, middle: string, stem = '#4d8f4a') => pixelArt([
  '.ppp.',
  'ppmpp',
  'pmmmp',
  'ppmpp',
  '.ppp.',
  '..s..',
  's.s..',
  '.ss..',
], { p: petal, m: middle, s: stem })

/** En bild på flera ställen i en ruta. */
export const spread = (art: Piece['art'], places: [x: number, y: number][]): Piece[] =>
  places.map(([x, y]) => ({ art, x, y }))
