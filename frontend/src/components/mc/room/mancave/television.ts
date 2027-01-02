import { type FurnitureGroup, stillThing } from '../furniture/group'
import { type Pen, shade } from '../pen'
import type { BikeSprite } from '../thick'

/** Bilden på tv:n. Mitten är x = 920, precis som på bordet och soffan. */
const SCREEN = { x: 865, y: 41, width: 110, height: 60 }
/** Så långt rullar banan innan samma hopp kommer tillbaka. */
const LAP = 170
/** Var på banan hojen är, räknat från bildens vänsterkant. */
const RIDER_X = 40

const wrap = (value: number, length: number) => ((value % length) + length) % length

function bench(pen: Pen, wood: string) {
  pen.frontBox(846, 153, 148, 20, 9, wood)
  for (let i = 0; i < 4; i++) {
    pen.rect(849 + i * 36, 136, 34, 14, shade(wood, 0.8))
    pen.rect(864 + i * 36, 142, 4, 1, '#c9a24a')
  }
}

/** Spelkonsolen, handkontrollen och fodralet på bänken. */
function gadgets(pen: Pen) {
  // Två vita skal med en svart kärna emellan och ett blått ljus.
  pen.rect(903, 122, 34, 3, '#f4f7fb')
  pen.rect(905, 125, 31, 4, '#161c29')
  pen.rect(903, 129, 34, 2, '#cfd8e6')
  pen.rect(905, 125, 31, 1, '#4f9fff')
  pen.rect(950, 126, 14, 5, '#e8edf4')
  pen.rect(953, 128, 2, 2, '#4f8fe0')
  pen.rect(872, 125, 12, 6, '#c93a32')
}

/** Markens höjd i Hojdhopp: en ramp, en lucka och en landning. */
function ground(x: number): number {
  const at = wrap(x, LAP)
  if (at < 30) return 15 * (at / 30) ** 2
  if (at < 88) return 0
  if (at < 108) return 9 * ((at - 88) / 20)
  return at < 140 ? 9 * (1 - (at - 108) / 32) : 0
}

/** Så högt är hojen, och hur mycket den lutar. Vart tredje hopp blir en volt. */
function jump(x: number): { height: number; lean: number } {
  const at = wrap(x, LAP)
  if (at < 26 || at > 104) return { height: ground(x), lean: -Math.atan2(ground(x + 5) - ground(x - 5), 10) }
  const t = (at - 26) / 78
  const flip = Math.floor(x / LAP) % 3 === 2 ? -2 * Math.PI * t : 0
  return { height: 11 * (1 - t) + 8 * t + Math.sin(Math.PI * t) * 17, lean: -0.5 * (1 - t) + 0.25 * t + flip }
}

/** Hojdhopp rullar när ingen spelar. */
function game(pen: Pen, time: number, rider: BikeSprite | null) {
  const { x, y, width, height } = SCREEN
  const road = time * 46
  pen.inside(x, y, width, height, () => {
    pen.rect(x, y, width, height, '#f2a06a')
    pen.rect(x, y, width, 12, '#7a4f8e')
    pen.rect(x, y + 12, width, 10, '#c9657f')
    pen.disc(x + 78, y + 27, 8, 8, '#ffe3a0')
    for (let i = 0; i < 9; i++) {
      const left = x + wrap(i * 15 - road * 0.25, 135) - 14
      const tall = 15 + ((i * 7) % 9)
      for (let j = 0; j < tall; j += 2) pen.rect(left + 6 - j * 0.28, y + 46 - tall + j, 1 + j * 0.56, 2, '#3b3160')
    }
    pen.rect(x, y + 44, width, 16, '#3b3160')
    for (let i = 0; i < width; i++) {
      const top = y + 52 - ground(road + i)
      pen.rect(x + i, top, 1, 30, '#8a5832')
      pen.rect(x + i, top, 1, 2, '#6f9a48')
    }
    if (!rider) return
    const { height: up, lean } = jump(road + RIDER_X)
    const { ctx } = pen
    ctx.save()
    ctx.translate(x + RIDER_X, Math.round(y + 52 - up - 11))
    ctx.rotate(lean)
    ctx.drawImage(rider.flat, -22, -13, 44, 24)
    ctx.restore()
  })
}

/** Tv:n på väggen med bänken under. */
export const television: FurnitureGroup = {
  things: ({ has, colors, rider }) => (has('sofa') ? [
    stillThing(151, { x: 844, y: 36, width: 154, height: 122 }, (pen) => {
      bench(pen, colors.wood)
      pen.rect(862, 38, 116, 68, '#0e131f')
      gadgets(pen)
    }),
    { y: 151.1, draw: (pen, { time }) => game(pen, time, rider) },
  ] : []),
  pools: ({ has }) => (has('sofa')
    ? [{ x: 920, y: 120, radiusX: 120, radiusY: 70, color: '#ffa06a', strength: 0.4 }]
    : []),
}
