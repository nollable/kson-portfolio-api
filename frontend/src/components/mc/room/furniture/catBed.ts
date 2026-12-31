import type { Pen } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

const MIDDLE = { x: 518, y: 184 }
const RUBBER = '#262d3d'

/** Däcket med filten. Katten ritas ovanpå, och sedan den främre kanten. */
function tyre(pen: Pen) {
  const { x, y } = MIDDLE
  pen.ellipse(x + 3, y + 11, 27, 9, 'rgba(8,10,20,.35)')
  for (let row = 10; row > 0; row--) pen.ellipse(x, y + row, 26, 9, row % 4 === 2 ? '#3b475c' : RUBBER)
  pen.ellipse(x, y, 26, 9, '#3b475c')
  pen.ellipse(x, y, 24, 8, '#323c50')
  pen.ellipse(x, y, 18, 6, '#8e2f3c')
  pen.ellipse(x, y + 1, 17, 5, '#c94b57')
  for (let i = -14; i < 15; i += 5) pen.rect(x + i, y - 2, 1, 5, '#e88d8d')
}

function bowl(pen: Pen) {
  pen.rect(554, 197, 13, 2, 'rgba(8,10,20,.35)')
  pen.rect(553, 192, 12, 5, '#4f8fe0')
  pen.rect(553, 192, 1, 5, '#8fbcf5')
  pen.ellipse(559, 192, 6, 2, '#7fb0f0')
  pen.ellipse(559, 192, 4, 1, '#8a5234')
}

/** Kattens plats: ett däck med en filt, och en matskål. */
export const catBed: FurnitureGroup = {
  things: () => [
    stillThing(195, { x: 488, y: 172, width: 62, height: 36 }, tyre),
    stillThing(196, { x: 490, y: 186, width: 78, height: 14 }, (pen) => {
      // Den främre kanten, framför katten.
      for (let i = -19; i <= 19; i++) {
        const y = MIDDLE.y + Math.round(Math.sqrt(1 - (i / 26) ** 2) * 9)
        pen.rect(MIDDLE.x + i, y - 2, 1, 2, '#46536a')
        pen.rect(MIDDLE.x + i, y, 1, 3, '#323c50')
      }
      bowl(pen)
    }),
  ],
}
