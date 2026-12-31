import { stillThing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT

/** Parasoll och kylväska. */
const summer: Decor = {
  garland: ['#ffd84a', '#4f8fe0', '#fff'],
  things: () => [stillThing(y, { x: x - 44, y: y - 88, width: 92, height: 98 }, (pen) => {
    pen.rect(x, y - 78, 2, 78, '#e8edf4')
    for (let row = 0; row < 24; row++) {
      const half = Math.floor(row * 1.6 + 4)
      for (let i = -half; i < half; i++) pen.rect(x + i, y - 84 + row, 1, 1, ((i + 60) / 9) % 2 < 1 ? '#e23a22' : '#fff')
    }
    pen.box(x + 10, y + 6, 24, 12, 8, '#4f8fe0')
    pen.rect(x + 10, y - 6, 24, 3, '#fff')
  })],
}
export default summer
