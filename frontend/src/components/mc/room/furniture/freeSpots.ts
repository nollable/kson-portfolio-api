import { drawCone } from '../extras/cone'
import { SPOTS } from '../measures'
import type { Pen } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

function cardboardBox(pen: Pen, x: number, y: number) {
  pen.box(x, y, 34, 20, 14, '#b98a55')
  pen.rect(x + 15, y - 20, 4, 20, '#d9c08a')
}

/** Den första tomma platsen får en kon, som ritas i extras/. Därefter varannan en kartong och varannan en kon. */
export const freeSpots: FurnitureGroup = {
  things: ({ freeSpots }) => freeSpots.flatMap((spot, i) => {
    if (i === 0) return []
    const { x, y } = SPOTS[spot]
    return [stillThing(y, { x: x + 30, y: y - 40, width: 70, height: 46 }, (pen) => {
      if (i % 2) cardboardBox(pen, x + 40, y - 2)
      else drawCone(pen, spot, 0)
    })]
  }),
}
