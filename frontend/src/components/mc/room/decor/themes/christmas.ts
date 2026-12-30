import { stillThing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT
const BULBS = ['#e23a22', '#f2c14a', '#4f8fe0', '#fff']

/** Granen med julklappar. */
const christmas: Decor = {
  garland: ['#e23a22', '#ffd84a', '#5fbf7a', '#6fc3ee'],
  things: () => [
    stillThing(y, { x: x - 38, y: y - 98, width: 84, height: 110 }, (pen) => {
      pen.rect(x - 26, y - 2, 60, 5, 'rgba(8,10,20,.35)')
      pen.rect(x - 4, y - 12, 8, 12, '#6b4226')
      for (let row = 0; row < 78; row++) {
        const half = Math.floor(6 + (row % 26) * 0.62 + row * 0.17)
        pen.rect(x - half, y - 90 + row, half * 2, 1, row % 26 > 22 ? '#1d5a38' : '#2f8a52')
        pen.rect(x + half - 4, y - 90 + row, 4, 1, '#1d5a38')
      }
      // Stjärnan.
      pen.rect(x - 1, y - 97, 3, 8, '#ffd84a')
      pen.rect(x - 4, y - 94, 9, 3, '#ffd84a')
      pen.box(x + 14, y + 6, 14, 10, 6, '#e23a22')
      pen.rect(x + 20, y - 4, 2, 10, '#fff')
      pen.box(x - 34, y + 8, 16, 8, 6, '#4f8fe0')
      pen.rect(x - 27, y, 2, 8, '#ffd84a')
    }),
    {
      y: y + 0.1,
      draw(pen, { time }) {
        for (let i = 0; i < 22; i++) {
          const row = Math.floor(8 + i * 3.2)
          const half = 4 + (row % 26) * 0.5 + row * 0.14
          pen.rect(x + Math.sin(i * 2.4) * half - 1, y - 90 + row, 2, 2, BULBS[(i + Math.floor(time * 2)) % 4])
        }
      },
    },
  ],
  glows: true,
}
export default christmas
