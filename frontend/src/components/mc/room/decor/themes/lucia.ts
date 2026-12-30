import { stillThing } from '../../furniture/group'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT
const CANDLES = Array.from({ length: 7 }, (_, i) => ({ x: x - 14 + i * 5, height: 18 - Math.abs(i - 3) * 3 }))

/** En ljusstake på en låda. */
const lucia: Decor = {
  garland: ['#ffe9a8'],
  things: ({ colors }) => [
    stillThing(y, { x: x - 22, y: y - 40, width: 50, height: 44 }, (pen) => {
      pen.box(x - 20, y, 34, 14, 10, colors.wood)
      for (const candle of CANDLES) pen.rect(candle.x, y - 20 - candle.height, 2, candle.height, '#fff')
      pen.rect(x - 16, y - 21, 36, 3, '#c9a24a')
    }),
    {
      y: y + 0.1,
      draw(pen, { time }) {
        for (const candle of CANDLES) {
          const top = y - 20 - candle.height
          pen.rect(candle.x, top - 3 - (Math.floor(time * 2 + candle.x) % 2), 1, 2, '#ffb02e')
          pen.rect(candle.x, top - 2, 1, 2, '#fff3c4')
        }
      },
    },
  ],
  glows: true,
}
export default lucia
