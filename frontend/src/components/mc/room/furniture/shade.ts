import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'
import { neonWord } from './sign'

const STEEL = '#8593a8'
const WORD = { x: -204, y: 26 }

/** Däcken som hänger på rad, rakt framifrån. */
function tyreRack(pen: Pen) {
  pen.rect(-308, 88, 88, 3, STEEL)
  for (const x of [-300, -264, -228]) pen.rect(x, 88, 2, 8, STEEL)
  for (let i = 0; i < 4; i++) {
    const x = -297 + i * 22
    pen.disc(x, 78, 11, 11, '#262d3d')
    pen.disc(x, 78, 9, 9, '#323c50')
    pen.disc(x, 78, 6, 6, '#1a2130')
    for (let k = 0; k < 10; k++) {
      const angle = (k * Math.PI) / 5
      pen.rect(x + Math.cos(angle) * 10, 78 + Math.sin(angle) * 10, 1, 1, '#4a556c')
    }
  }
}

/** Aluminiumstegen mot väggen. */
function ladder(pen: Pen) {
  for (let row = 0; row < 122; row++) {
    const lean = Math.floor(row * 0.08)
    pen.rect(-72 - lean, 22 + row, 2, 1, '#aab6c6')
    pen.rect(-54 - lean, 22 + row, 2, 1, STEEL)
    if (row % 12 === 8) pen.rect(-70 - lean, 22 + row, 16, 2, '#bcc7d7')
  }
}

function boxes(pen: Pen) {
  for (const [x, y, width, height] of [[-322, 156, 40, 24], [-276, 154, 30, 17], [-316, 132, 28, 16]]) {
    pen.box(x, y, width, height, 9, '#a87c4c')
    pen.rect(x + width / 2 - 2, y - height, 4, height, '#c9ae7c')
    pen.rect(x + 4, y - 7, 8, 3, shade('#a87c4c', 0.7))
  }
}

/** Den inre delen av garaget, där de sålda hojarna står: skylten, däcken, stegen och flyttkartongerna. */
export const shadePart: FurnitureGroup = {
  background: tyreRack,
  things: () => [
    stillThing(145, { x: -86, y: 20, width: 36, height: 126 }, ladder),
    stillThing(157, { x: -326, y: 104, width: 96, height: 58 }, boxes),
  ],
  pools: ({ colors }) => [{ x: -152, y: 36, radiusX: 95, radiusY: 44, color: colors.accent, strength: 0.32 }],
  glow: ({ colors }) => (pen) => pen.faded(0.75, () => neonWord(pen, 'MINNEN', WORD.x, WORD.y, colors.accent)),
}
