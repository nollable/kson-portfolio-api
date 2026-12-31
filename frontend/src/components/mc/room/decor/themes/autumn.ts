import { stillThing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT
const LEAVES = ['#c9502a', '#e08a2c', '#f2c14a', '#8a3d22']

/** En lövhög med kratta. */
const autumn: Decor = {
  garland: ['#e08a2c', '#c9502a'],
  things: () => [stillThing(y, { x: x - 36, y: y - 70, width: 76, height: 82 }, (pen) => {
    for (let i = 0; i < 120; i++) {
      const angle = i * 2.4
      const distance = Math.sqrt(i) * 2.8
      const pile = (Math.max(0, 14 - distance * 0.6) * (i % 4)) / 4
      pen.rect(x + Math.cos(angle) * distance, y - 6 + Math.sin(angle) * distance * 0.3 - pile, 3, 2, LEAVES[i % 4])
    }
    for (let k = 0; k < 62; k++) pen.rect(x + 16 + k * 0.25, y - 4 - k, 2, 1, '#b98a55')
    pen.rect(x + 8, y - 5, 18, 3, '#8593a8')
  })],
}
export default autumn
