import { type FurnitureGroup, stillThing } from '../furniture/group'
import type { Ball } from '../games/pool'
import { type Pen, shade } from '../pen'

/** Duken. Bollarnas lägen i games/pool.ts räknas härifrån. */
const CLOTH = { x: 771, y: 328 }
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
  // Kön.
  for (let i = 0; i < 46; i++) pen.rect(x - 8 + i * 0.9, y - 10 - i * 0.62, 2, 1, i > 38 ? '#eadfc8' : '#c9803a')
}

function drawBalls(pen: Pen, balls: Ball[]) {
  for (const { x, y, color } of balls) {
    pen.disc(CLOTH.x + x, CLOTH.y + 1 + y, 2, 2, color)
    pen.rect(CLOTH.x - 1 + x, CLOTH.y - 1 + y, 1, 1, '#fff')
  }
}

export const poolTable: FurnitureGroup = {
  things: ({ has, colors }) => (has('pool')
    ? [
      stillThing(396, { x: 754, y: 318, width: 156, height: 86 }, (pen) => table(pen, colors.wood)),
      { y: 396.1, draw: (pen, { balls }) => drawBalls(pen, balls) },
    ]
    : []),
  pools: ({ has }) => (has('pool')
    ? [{ x: 834, y: 350, radiusX: 120, radiusY: 60, color: '#fff0c4', strength: 0.95 }]
    : []),
}
