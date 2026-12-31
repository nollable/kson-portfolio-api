import { type FurnitureGroup, type Moment, stillThing } from '../furniture/group'
import { ROOM } from '../measures'
import type { Pen } from '../pen'
import { SPOT } from './spot'

/** En båge mellan två fästen. */
const BOW = 95
const BULB_GAP = 12
const sag = (x: number) => Math.sin((((x - ROOM.left) % BOW) / BOW) * Math.PI) * 7

/** Slingan i temats färger, längs hela taket. */
function garland(colors: string[]): (pen: Pen, moment: Moment) => void {
  const cable = stillThing(0, { x: ROOM.left, y: 0, width: ROOM.width, height: 14 }, (pen) => {
    for (let x = ROOM.left; x < ROOM.right; x += 2) pen.rect(x, 4 + sag(x), 2, 1, '#1d5a38')
  })
  return (pen, moment) => {
    cable.draw(pen, moment)
    for (let i = 0; i < ROOM.width / BULB_GAP; i++) {
      const x = ROOM.left + i * BULB_GAP + 9
      // Neonskylten ska gå att läsa.
      if (x > 294 && x < 430) continue
      const y = 5 + sag(x)
      const lit = (Math.floor(moment.time * 1.5) + i) % 4 !== 0
      const color = colors[i % colors.length]
      pen.faded(lit ? 0.3 : 0.1, () => pen.rect(x - 2, y - 1, 6, 6, color))
      pen.faded(lit ? 1 : 0.5, () => pen.rect(x, y, 2, 3, color))
    }
  }
}

/** Den varma slingan i mancaven, när det inte finns något pynt. */
function warmLights(): (pen: Pen, moment: Moment) => void {
  return stillThing(0, { x: 740, y: 0, width: 400, height: 20 }, (pen) => {
    for (let i = 0; i < 34; i++) {
      const x = 746 + i * 12
      const y = 6 + Math.sin(((i % 8) / 8) * Math.PI) * 6
      pen.rect(x, y, 2, 3, '#ffd98a')
      pen.faded(0.3, () => pen.rect(x - 2, y - 1, 6, 6, '#ffc25a'))
    }
  }).draw
}

/** Pyntet på golvet och slingan i taket, efter temat. */
export const decorations: FurnitureGroup = {
  things: (look) => look.decor?.things(look) ?? [],
  pools: ({ decor }) => (decor?.glows
    ? [{ x: SPOT.x, y: 312, radiusX: 80, radiusY: 70, color: '#ffcf7a', strength: 0.5 }]
    : []),
  glow: ({ decor }) => (decor ? garland(decor.garland) : warmLights()),
}
