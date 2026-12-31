import type { Pen } from '../../pen'
import type { Decor } from '../decor'
import { SPOT } from '../spot'

const { x, y } = SPOT
const BALLOONS = [
  { color: '#ffd84a', side: -16, down: 0 },
  { color: '#e8edf4', side: 0, down: 10 },
  { color: '#e0457f', side: 14, down: -4 },
]

function balloon(pen: Pen, { color, side, down }: (typeof BALLOONS)[number], bob: number) {
  const center = y - 70 + down + bob
  for (let i = 0; i < 44 - down; i++) pen.rect(x + side * (1 - i / 50), center + 12 + i, 1, 1, '#aab6c6')
  for (let row = -12; row <= 12; row++) {
    const half = Math.floor(Math.sqrt(144 - row * row) * 0.85)
    pen.rect(x + side - half, center + row, half * 2, 1, color)
  }
  pen.rect(x + side - 5, center - 6, 3, 4, '#fff')
}

/** Ballonger som gungar sakta. */
const newYear: Decor = {
  garland: ['#ffd84a', '#e8edf4', '#e0457f'],
  things: () => [{
    y,
    draw(pen, { time }) {
      BALLOONS.forEach((each, i) => balloon(pen, each, Math.sin(time * 1.5 + i) * 2))
      pen.box(x - 6, y + 2, 12, 10, 6, '#39435a')
    },
  }],
}
export default newYear
