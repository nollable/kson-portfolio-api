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
  pen.rect(x - 8, y, 20, 3, '#c95a18')
  pen.rect(x - 4 + knocks, y - 5, 12, 5, '#f47b20')
  pen.rect(x - 2 + knocks * 2, y - 10, 8, 5, '#eef4fb')
  pen.rect(x + knocks * 3, y - 16, 4, 6, '#f47b20')
}
