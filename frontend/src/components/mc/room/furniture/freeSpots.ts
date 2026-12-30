import { SPOTS } from '../measures'
import type { Pen } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

function cone(pen: Pen, x: number, y: number) {
  pen.rect(x - 8, y, 20, 3, '#c95a18')
  pen.rect(x - 4, y - 5, 12, 5, '#f47b20')
  pen.rect(x - 2, y - 10, 8, 5, '#eef4fb')
  pen.rect(x, y - 16, 4, 6, '#f47b20')
}

function cardboardBox(pen: Pen, x: number, y: number) {
  pen.box(x, y, 34, 20, 14, '#b98a55')
  pen.rect(x + 15, y - 20, 4, 20, '#d9c08a')
}

/** Varannan tom plats får en kon och varannan en kartong. */
export const freeSpots: FurnitureGroup = {
  things: ({ freeSpots }) => freeSpots.map((spot, i) => {
    const { x, y } = SPOTS[spot]
    return stillThing(y, { x: x + 30, y: y - 40, width: 70, height: 46 }, (pen) => {
      if (i % 2) cardboardBox(pen, x + 40, y - 2)
      else cone(pen, x + 58, y - 4)
    })
  }),
}
