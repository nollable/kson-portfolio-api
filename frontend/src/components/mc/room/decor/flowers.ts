import { type Thing, stillThing } from '../furniture/group'
import type { Pen } from '../pen'
import { SPOT } from './spot'

const PETALS = ['#ffd84a', '#e0457f', '#f47b20', '#b98ae8']

/** En kruka med sju blommor. more ritar det som står bredvid. */
export function flowerPot(pot: string, stem: string, more?: (pen: Pen) => void): Thing {
  const { x, y } = SPOT
  return stillThing(y, { x: x - 60, y: y - 80, width: 120, height: 92 }, (pen) => {
    pen.box(x - 9, y, 18, 16, 6, pot)
    for (let i = 0; i < 7; i++) {
      const angle = -0.9 + i * 0.3
      for (let k = 0; k < 44; k++) pen.rect(x + 2 + Math.sin(angle) * k, y - 19 - Math.cos(angle) * k, 1, 1, stem)
      const headX = x + Math.sin(angle) * 44
      const headY = y - 20 - Math.cos(angle) * 44
      const color = PETALS[i % 4]
      pen.rect(headX - 1, headY - 3, 6, 7, color)
      pen.rect(headX, headY - 5, 1, 3, color)
      pen.rect(headX + 3, headY - 5, 1, 3, color)
    }
    more?.(pen)
  })
}
