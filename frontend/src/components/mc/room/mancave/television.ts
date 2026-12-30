import { type FurnitureGroup, stillThing } from '../furniture/group'
import { type Pen, shade } from '../pen'
import type { BikeSprite } from '../thick'

/** Bilden på tv:n. Mitten är x = 920, precis som på bordet och soffan. */
const SCREEN = { x: 865, y: 41, width: 110, height: 60 }
/** Så långt rullar vägen innan samma kon kommer tillbaka. */
const LAP = 150

const wrap = (value: number, length: number) => ((value % length) + length) % length

function bench(pen: Pen, wood: string) {
  pen.frontBox(846, 153, 148, 20, 9, wood)
  for (let i = 0; i < 4; i++) {
    pen.rect(849 + i * 36, 136, 34, 14, shade(wood, 0.8))
    pen.rect(864 + i * 36, 142, 4, 1, '#c9a24a')
  }
}

/** Spelkonsolen, handkontrollen och fodralet på bänken. */
function gadgets(pen: Pen, accent: string) {
  pen.rect(908, 127, 24, 4, '#1b2230')
  pen.rect(912, 126, 8, 1, accent)
  pen.rect(950, 126, 14, 5, '#e8edf4')
  pen.rect(953, 128, 2, 2, '#4f8fe0')
  pen.rect(872, 125, 12, 6, '#c93a32')
}

/** Spelet som rullar: hojen hoppar över konen. */
function game(pen: Pen, time: number, rider: BikeSprite | null) {
  const { x, y, width, height } = SCREEN
  const road = time * 42
  pen.inside(x, y, width, height, () => {
    pen.rect(x, y, width, height, '#6fc3ee')
    pen.rect(x, y, width, 18, '#9ad8f5')
    for (let i = 0; i < 8; i++) pen.rect(x + wrap(i * 17 - time * 8, 136) - 26, 68 - ((i * 5) % 9), 24, 20, '#3f7f8a')
    pen.rect(x, 82, width, 19, '#4a566e')
    for (let i = 0; i < 7; i++) pen.rect(x + wrap(i * 17 - road, 119) - 8, 94, 9, 1, '#fff')
    const driven = road % LAP
    const cone = x + width - driven
    pen.rect(cone, 84, 4, 8, '#f47b20')
    pen.rect(cone - 1, 87, 6, 2, '#fff')
    const jump = driven > 40 && driven < 125 ? Math.max(0, Math.sin((driven - 55) / 22)) * 13 : 0
    if (rider) pen.ctx.drawImage(rider.flat, 880, Math.round(65 - jump), 50, 27)
  })
}

/** Tv:n på väggen med bänken under. */
export const television: FurnitureGroup = {
  things: ({ has, colors, rider }) => (has('sofa') ? [
    stillThing(151, { x: 844, y: 36, width: 154, height: 122 }, (pen) => {
      bench(pen, colors.wood)
      pen.rect(862, 38, 116, 68, '#0e131f')
      gadgets(pen, colors.accent)
    }),
    { y: 151.1, draw: (pen, { time }) => game(pen, time, rider) },
  ] : []),
  pools: ({ has }) => (has('sofa')
    ? [{ x: 920, y: 120, radiusX: 120, radiusY: 70, color: '#6fc3ee', strength: 0.4 }]
    : []),
}
