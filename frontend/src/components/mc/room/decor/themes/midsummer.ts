import { stillThing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT
const LEAF = '#3f8a4a'

/** Midsommarstången. */
const midsummer: Decor = {
  garland: ['#fff', '#ffd84a', '#4f8fe0'],
  things: () => [stillThing(y, { x: x - 34, y: y - 104, width: 70, height: 112 }, (pen) => {
    pen.rect(x - 1, y - 100, 4, 100, LEAF)
    pen.rect(x - 24, y - 82, 50, 4, LEAF)
    for (let i = 0; i < 14; i++) {
      pen.rect(x - 1 + (i % 2) * 2, y - 98 + i * 7, 2, 2, ['#fff', '#ffd84a', '#4f8fe0', '#e0457f'][i % 4])
    }
    // Kransarna.
    for (const side of [-20, 20]) {
      for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * 2 * Math.PI
        pen.rect(x + side + Math.cos(angle) * 9, y - 66 + Math.sin(angle) * 11, 3, 3, i % 3 ? LEAF : '#fff')
      }
    }
    pen.box(x - 10, y + 4, 22, 6, 6, '#6b8f4a')
  })],
}
export default midsummer
