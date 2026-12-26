import { type PixelArt, pixelArt, pixelTile } from './pixels'

export interface Firework {
  /** Från vänster. */
  at: string
  /** Hur högt över botten den smäller, i pixlar i bilden. */
  up: number
  color: string
  /** Sekunder in i varvet. */
  start: number
}

/** Varje raket smäller en gång per varv. */
export const CYCLE_S = 9

// Fler än tre blixtar i sekunden kan utlösa anfall (WCAG 2.3.1). fireworks.test.ts räknar smällarna.
export const FIREWORKS: Firework[] = [
  { at: '8%', up: 10, color: '#ff6b81', start: 0 },
  { at: '71%', up: 12, color: '#ffd166', start: 1 },
  { at: '39%', up: 9, color: '#7cc4ff', start: 2 },
  { at: '62%', up: 9, color: '#6fe0a8', start: 2.5 },
  { at: '88%', up: 11, color: '#c79bff', start: 4 },
  { at: '23%', up: 12, color: '#6fe0a8', start: 5 },
  { at: '80%', up: 10, color: '#7cc4ff', start: 5.5 },
  { at: '55%', up: 11, color: '#ff9a5a', start: 7 },
  { at: '31%', up: 10, color: '#ffd166', start: 8 },
]

/** I marginalerna, bakom sidan. */
export const BIG_FIREWORKS: [Firework, Firework] = [
  { at: '50%', up: 80, color: '#ffd166', start: 3 },
  { at: '50%', up: 100, color: '#ff6b81', start: 6 },
]

const SMALL = [
  '........c........',
  '......c...c......',
  '.....c.www.c.....',
  '......w...w......',
  '....c.w...w.c....',
]
const MIDDLE = [
  '........c........',
  '.....c.....c.....',
  '......c...c......',
  '...c....w....c...',
  '....c.w...w.c....',
  '.................',
  '..cc.w.....w.cc..',
]
const LARGE = [
  '........c........',
  '....c...c...c....',
  '.....c.....c.....',
  '........w........',
  '.c...w.....w...c.',
  '..c...........c..',
  '.................',
  '.................',
  'cc.w.........w.cc',
]

/** Hela smällen, 17 x 17 pixlar, från den övre halvan. Sista raden är mitten. */
function whole(half: string[], color: string): PixelArt {
  const empty = Array.from({ length: 9 - half.length }, () => '.'.repeat(17))
  const top = [...empty, ...half]
  return pixelArt([...top, ...top.slice(0, -1).reverse()], { c: color, w: '#fffbea' })
}

/** Smällens tre steg. */
export const burst = (color: string) => ({
  small: whole(SMALL, color), middle: whole(MIDDLE, color), large: whole(LARGE, color),
})

const HOUSES = pixelArt([
  '..............t.................................................',
  '..............t.......................................t.........',
  '.............ttt......................................t.........',
  '.............hhh.............hhhhhh..................hhh........',
  '......hhhh...hyh......hhhhh..hyhhyh.........hhhhh...hhhhh.......',
  '.hhhhhhyhhh..hhh.hhhhhhhyhh..hhhhhhhhhhhh..hhhyhhh..hyhyh..hhhhh',
  'hhyhhyhhhhhhhhhhhhhyhhhhhhhhhhyhhhhhyhhyhhhhhhhhyhhhhhhhhhhhyhhh',
  'hhhhhhhyhhhyhhyhhhhhhyhhhyhhhhhhyhhhhhhhhhyhhhhhhhhhhyhhhyhhhhyh',
], { h: '#262a5c', t: '#343974', y: '#f3e2a9' })

/** Staden med tända fönster. */
export const SKYLINE = pixelTile(64, 8, [{ art: HOUSES, x: 0, y: 0 }])
