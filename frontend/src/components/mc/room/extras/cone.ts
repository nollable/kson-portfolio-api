import type { GarageSpot } from '../../../../api/types'
import { SPOTS } from '../measures'
import type { Pen } from '../pen'
import { drawArt } from './art'

/** Så många klick tål konen. */
export const KNOCKS = 3

const TRICYCLE = [
  '....rr......', '...r..r.....', '...r........', '..rrrr....y.', '..r..rrrryy.',
  '.www..r..www', 'w...w.r.w...w', 'w.k.wrrrw.k.w', 'w...w...w...w', '.www.....www.',
]
const COLORS = { r: '#e23a22', w: '#1b2230', y: '#f2c14a', k: '#aab6c6' }

/** Det som står på den första lediga platsen. Konen lutar mer för varje klick. */
export function drawCone(pen: Pen, spot: GarageSpot, knocks: number): void {
  const x = SPOTS[spot].x + 58
  const y = SPOTS[spot].y - 4
  if (knocks >= KNOCKS) {
    drawArt(pen, TRICYCLE, COLORS, x - 4, y - 8)
    return
  }
  drawTrafficCone(pen, x + 2, y + 2, knocks)
}

const CONE_HEIGHT = 24
const ORANGE = '#f47b20'
const WHITE = '#eef4fb'
const DARK_SIDE: Readonly<Record<string, string>> = { [ORANGE]: '#b9520f', [WHITE]: '#a9b5c6' }
const LIGHT_SIDE: Readonly<Record<string, string>> = { [ORANGE]: '#ff9d4d', [WHITE]: '#ffffff' }

/** En rund kon på en fyrkantig fot. x är mitten och y golvet. lean är hur många pixlar toppen har flyttat sig, delat med tre. */
function drawTrafficCone(pen: Pen, x: number, y: number, lean: number): void {
  pen.box(x - 15, y, 22, 3, 8, '#c95a18')
  const floor = y - 6
  for (let up = -3; up <= CONE_HEIGHT; up++) {
    const half = 8 - Math.max(0, up) * 0.26
    const middle = Math.round(x + (Math.max(0, up) / CONE_HEIGHT) * lean * 3)
    for (let dx = -Math.floor(half); dx <= half; dx++) {
      // Nederkanten och banden är bågar, eftersom konen är rund och syns uppifrån.
      const height = up + Math.round(Math.sqrt(1 - (dx / (half + 0.5)) ** 2) * half * 0.35)
      if (height < 0) continue
      const color = (height >= 8 && height < 13) || (height >= 18 && height < 21) ? WHITE : ORANGE
      const tone = dx > half * 0.45 ? DARK_SIDE[color] : dx < -half * 0.35 && dx > -half * 0.8 ? LIGHT_SIDE[color] : color
      pen.rect(middle + dx, floor - up, 1, 1, tone)
    }
  }
  // Hålet i toppen.
  pen.rect(x + lean * 3 - 1, floor - CONE_HEIGHT, 3, 1, '#7a3408')
}
