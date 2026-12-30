import { type FurnitureGroup, stillThing } from '../furniture/group'
import { type Pen, shade } from '../pen'

/** Duken. Bollarnas lägen räknas härifrån. */
const CLOTH = { x: 771, y: 328 }
const COLORS = [
  '#f2c14a', '#3d72b8', '#c93a32', '#7a4ac0', '#f47b20', '#1b2230', '#8c1822', '#e0688f', '#6fc3ee', '#eadfc8',
]

interface Ball { x: number; y: number; color: string }

/** Den vita bollen och de tio andra i en triangel. */
function rackedBalls(): Ball[] {
  const balls = [{ x: 29, y: 21, color: '#fff' }]
  for (let column = 0; column < 4; column++) {
    for (let i = 0; i <= column; i++) {
      balls.push({ x: 88 + column * 5, y: 21 + (i - column / 2) * 5, color: COLORS[balls.length - 1] })
    }
  }
  return balls
}

function table(pen: Pen, wood: string) {
  const x = 764
  const y = 398
  pen.rect(x + 4, y, 138, 4, 'rgba(8,10,20,.4)')
  for (const leg of [x + 4, x + 126]) pen.rect(leg, y - 18, 10, 18, shade(wood, 0.6))
  pen.rect(x, y - 76, 140, 54, shade(wood, 1.2))
  pen.rect(x, y - 24, 140, 10, shade(wood, 0.85))
  pen.rect(CLOTH.x, CLOTH.y, 126, 43, '#1f7a55')
  pen.rect(CLOTH.x, CLOTH.y, 126, 2, '#145a3d')
  for (let i = 0; i < 6; i++) pen.disc(x + 8 + (i % 3) * 62, y - 70 + Math.floor(i / 3) * 43, 4, 3, '#0e131f')
  pen.rect(x + 36, y - 69, 1, 41, '#3a9a72')
  for (const ball of rackedBalls()) {
    pen.disc(CLOTH.x + ball.x, CLOTH.y + 1 + ball.y, 2, 2, ball.color)
    pen.rect(CLOTH.x - 1 + ball.x, CLOTH.y - 1 + ball.y, 1, 1, '#fff')
  }
  // Kön.
  for (let i = 0; i < 46; i++) pen.rect(x - 8 + i * 0.9, y - 10 - i * 0.62, 2, 1, i > 38 ? '#eadfc8' : '#c9803a')
}

export const poolTable: FurnitureGroup = {
  things: ({ has, colors }) => (has('pool')
    ? [stillThing(396, { x: 754, y: 318, width: 156, height: 86 }, (pen) => table(pen, colors.wood))]
    : []),
  pools: ({ has }) => (has('pool')
    ? [{ x: 834, y: 350, radiusX: 120, radiusY: 60, color: '#fff0c4', strength: 0.95 }]
    : []),
}
