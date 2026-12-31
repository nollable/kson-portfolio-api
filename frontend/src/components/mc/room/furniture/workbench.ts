import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

const STEEL = '#aab6c6'
const IRON = '#59657a'

function bench(pen: Pen, wood: string, cabinet: string) {
  pen.box(286, 140, 150, 6, 12, wood)
  pen.rect(290, 140, 8, 20, shade(wood, 0.6))
  pen.rect(424, 140, 8, 20, shade(wood, 0.6))
  pen.box(330, 160, 60, 20, 2, cabinet)
  for (let i = 0; i < 3; i++) pen.rect(334, 143 + i * 6, 52, 1, shade(cabinet, 0.6))
}

function vice(pen: Pen) {
  pen.rect(296, 120, 14, 8, '#7f8da3')
  pen.rect(292, 118, 8, 4, STEEL)
  pen.rect(306, 116, 3, 6, STEEL)
}

function lampAndMug(pen: Pen, cabinet: string) {
  pen.rect(398, 129, 12, 3, '#23293a')
  for (let k = 0; k < 18; k++) pen.rect(403 + k * 0.35, 128 - k, 2, 1, '#8593a8')
  for (let k = 0; k < 7; k++) pen.rect(400 - k * 0.3, 108 + k, 14 + k * 0.4, 1, cabinet)
  pen.rect(402, 115, 10, 1, '#fff3c4')
  pen.rect(418, 125, 6, 7, '#eef2f8')
  pen.rect(424, 127, 2, 3, '#eef2f8')
}

/** Den isärskruvade motorn på en blå duk. */
function engine(pen: Pen) {
  pen.rect(312, 131, 78, 5, '#3d72b8')
  // Vevhuset.
  pen.rect(318, 120, 26, 13, '#8593a8')
  pen.rect(318, 120, 26, 2, '#c3cddb')
  pen.rect(322, 124, 8, 7, IRON)
  pen.rect(324, 126, 4, 3, '#d8dee8')
  // Cylindern som sitter kvar, med kylflänsar.
  for (let k = 0; k < 12; k++) pen.rect(330 + k * 0.6, 119 - k, 11, 1, k % 2 ? STEEL : IRON)
  pen.rect(337, 104, 13, 3, '#d8dee8')
  // Vevstaken som sticker upp.
  pen.rect(316, 112, 5, 8, STEEL)
  pen.rect(317, 104, 3, 8, '#c3cddb')
  // Den lösa cylindern.
  for (let k = 0; k < 6; k++) pen.rect(350 + k * 2, 123, 1, 10, IRON)
  pen.rect(350, 125, 13, 2, STEEL)
  pen.rect(350, 129, 13, 2, STEEL)
  // Kolven.
  pen.rect(367, 126, 7, 7, '#d8dee8')
  pen.rect(367, 128, 7, 1, IRON)
  pen.rect(370, 120, 2, 6, STEEL)
  // Muttrar.
  pen.rect(378, 131, 2, 2, '#f2c14a')
  pen.rect(382, 130, 2, 2, '#f2c14a')
  pen.rect(385, 132, 2, 2, '#f2c14a')
}

/** Det som står på bänken när motorn är bortvald. */
function cans(pen: Pen) {
  pen.rect(350, 122, 6, 8, '#e23a22')
  pen.rect(360, 124, 5, 6, '#eef2f8')
  pen.box(372, 130, 14, 5, 4, '#5f6d86')
}

/** Mekbänken med skruvstäd, lampa och motorn. */
export const workbench: FurnitureGroup = {
  things: ({ colors, has }) => [
    stillThing(134, { x: 284, y: 100, width: 172, height: 64 }, (pen) => {
      bench(pen, colors.wood, colors.cabinet)
      vice(pen)
      lampAndMug(pen, colors.cabinet)
      if (has('engine')) engine(pen)
      else cans(pen)
    }),
  ],
  pools: () => [{ x: 406, y: 122, radiusX: 26, radiusY: 16, color: '#ffe2a0', strength: 0.6 }],
}
