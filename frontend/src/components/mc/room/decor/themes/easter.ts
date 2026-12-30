import type { Decor } from '../decor'
import { SPOT } from '../spot'
import { flowerPot } from '../flowers'

/** Påskris och målade ägg. */
const easter: Decor = {
  garland: ['#ffd84a', '#b98ae8', '#5fbf7a'],
  things: () => [flowerPot('#5fb7c9', '#7a5636', (pen) => {
    const eggs = [{ color: '#ffd84a', at: -26 }, { color: '#e0457f', at: 18 }, { color: '#5fbf7a', at: 28 }]
    for (const { color, at } of eggs) {
      const x = SPOT.x + at
      pen.rect(x + 1, SPOT.y, 4, 8, color)
      pen.rect(x, SPOT.y + 2, 6, 5, color)
      pen.rect(x, SPOT.y + 4, 6, 1, '#fff')
    }
  })],
}
export default easter
