import { stillThing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT
const COAL = '#1b2230'

/** En snögubbe som ännu inte har smält. */
const winter: Decor = {
  garland: ['#dff1ff', '#9fd0ff'],
  things: () => [stillThing(y, { x: x - 22, y: y - 74, width: 48, height: 80 }, (pen) => {
    pen.rect(x - 20, y - 1, 42, 4, 'rgba(8,10,20,.3)')
    for (const [radius, up] of [[16, 12], [12, 34], [8, 52]]) {
      for (let row = -radius; row <= radius; row++) {
        const half = Math.floor(Math.sqrt(radius ** 2 - row ** 2))
        pen.rect(x - half, y - up + row, half * 2, 1, row > radius / 3 ? '#b9c9e2' : '#eef4fb')
      }
    }
    pen.rect(x + 1, y - 54, 2, 2, COAL)
    pen.rect(x + 6, y - 54, 2, 2, COAL)
    pen.rect(x + 4, y - 51, 7, 2, '#f47b20')
    // Halsduken och hatten.
    pen.rect(x - 8, y - 44, 17, 3, '#e23a22')
    pen.rect(x - 7, y - 62, 15, 3, COAL)
    pen.rect(x - 4, y - 70, 9, 8, COAL)
  })],
}
export default winter
