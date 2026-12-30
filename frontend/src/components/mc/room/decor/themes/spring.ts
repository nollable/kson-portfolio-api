import type { Decor } from '../decor'
import { flowerPot } from '../flowers'

const spring: Decor = {
  garland: ['#e0688f', '#fff'],
  things: () => [flowerPot('#c9603a', '#3f8a4a')],
}
export default spring
