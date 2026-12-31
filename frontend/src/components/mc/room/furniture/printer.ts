import type { Pen } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

const ORANGE = '#f47b20'
/** Sekunder för en utskrift. */
const PRINT_TIME = 10

function machine(pen: Pen, wood: string) {
  pen.box(464, 152, 44, 20, 8, wood)
  pen.rect(470, 102, 2, 28, ORANGE)
  pen.rect(500, 102, 2, 28, ORANGE)
  pen.rect(470, 100, 32, 3, ORANGE)
  pen.rect(468, 128, 36, 4, '#23293a')
  pen.rect(472, 111, 28, 2, '#aab6c6')
}

/** 3D-skrivaren på sin låda. Skrivhuvudet åker fram och tillbaka medan delen växer. */
export const printer: FurnitureGroup = {
  things({ colors, has }) {
    if (!has('printer')) return []
    return [
      stillThing(151, { x: 462, y: 98, width: 56, height: 58 }, (pen) => machine(pen, colors.wood)),
      {
        y: 151.5,
        draw(pen, { time }) {
          pen.rect(475 + Math.abs(((time * 24) % 40) - 20), 111, 5, 5, '#1b2230')
          const height = Math.round((10 * (time % PRINT_TIME)) / PRINT_TIME)
          pen.rect(482, 128 - height, 9, height, '#4f8fe0')
        },
      },
    ]
  },
}
