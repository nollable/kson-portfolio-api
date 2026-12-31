import { stillThing, type Thing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

/** Pumpan står still, men ljuset inuti fladdrar. */
function pumpkin(x: number, y: number, size: number): Thing[] {
  const part = size / 13
  return [
    stillThing(y, { x: x - size - 2, y: Math.floor(y - size * 2), width: size * 2 + 4, height: size * 2 + 4 }, (pen) => {
      for (let row = Math.ceil(-size * 0.8); row <= size * 0.8; row++) {
        const half = Math.floor(Math.sqrt(1 - (row / (size * 0.82)) ** 2) * size)
        for (let i = -half; i < half; i++) {
          pen.rect(x + i, y - size * 0.8 + row, 1, 1, (i + 40) % 6 < 1 ? '#b8560f' : '#f07a1c')
        }
      }
      pen.rect(x - 1, y - size * 1.9, 3, 5, '#3f7a3a')
    }),
    {
      y: y + 0.1,
      draw(pen, { time }) {
        const color = Math.floor(time * 2) % 5 ? '#ffe27a' : '#ffb02e'
        pen.rect(x - 6 * part, y - size, 3, 3, color)
        pen.rect(x + 4 * part, y - size, 3, 3, color)
        pen.rect(x - 6 * part, y - size * 0.5, Math.round(12 * part), 2, color)
      },
    },
  ]
}

const halloween: Decor = {
  garland: ['#f47b20', '#a35fe0'],
  things: () => [...pumpkin(SPOT.x - 14, SPOT.y, 13), ...pumpkin(SPOT.x + 16, SPOT.y + 8, 9)],
  glows: true,
}
export default halloween
