import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

const STEEL = '#aab6c6'
const DARK = '#1b2230'

function castor(pen: Pen, x: number, y: number) {
  pen.rect(x + 1, y - 5, 3, 2, STEEL)
  pen.disc(x + 2, y - 2, 2, 2, DARK)
  pen.rect(x + 2, y - 2, 1, 1, STEEL)
}

/** Rullvagnen: tre lådor, en hylla och en bricka med verktyg ovanpå. */
function cart(pen: Pen, color: string) {
  const [x, y] = [392, 200]
  pen.rect(x + 2, y + 1, 52, 4, 'rgba(8,10,20,.35)')
  castor(pen, x + 46, y - 6)
  castor(pen, x + 1, y + 3)
  castor(pen, x + 35, y + 3)
  // Lådorna.
  pen.box(x, y - 3, 40, 27, 11, color)
  for (const [i, height] of [5, 5, 10].entries()) {
    const top = y - 28 + i * 7
    pen.rect(x + 2, top, 36, height, shade(color, 1.14))
    pen.rect(x + 2, top + height, 36, 1, shade(color, 0.55))
    pen.rect(x + 11, top + 1, 18, 1, '#e8edf4')
    pen.rect(x + 11, top + 2, 18, 1, shade(color, 0.6))
  }
  // Brickan: en gummimatta med en kant runt.
  for (let i = 1; i < 11; i++) pen.rect(x + i + 1, y - 30 - i, 37, 1, '#2f384c')
  pen.rect(x, y - 33, 40, 3, shade(color, 1.3))
  // Handtaget på sidan.
  for (let i = 0; i < 8; i++) pen.rect(x + 43 + i, y - 27 - i, 2, 2, STEEL)
  // Verktygen: en blocknyckel, en hylsnyckel, hylsor och en burk.
  for (let i = 0; i < 12; i++) pen.rect(x + 6 + i, y - 35 - i / 3, 2, 1, '#d8dee8')
  pen.rect(x + 4, y - 36, 3, 3, '#d8dee8')
  pen.rect(x + 17, y - 41, 3, 3, '#d8dee8')
  for (let i = 0; i < 4; i++) {
    pen.rect(x + 22 + i * 4, y - 37, 3, 3, STEEL)
    pen.rect(x + 22 + i * 4, y - 37, 3, 1, '#f1f6fc')
  }
  pen.rect(x + 37, y - 48, 6, 10, '#3d72b8')
  pen.rect(x + 37, y - 48, 1, 10, '#6d9be0')
  pen.rect(x + 37, y - 45, 6, 3, '#eef2f8')
  pen.rect(x + 39, y - 50, 2, 2, '#e23a22')
}

/** Den låga garagedomkraften. */
function jack(pen: Pen) {
  const [x, y] = [437, 222]
  pen.rect(x + 2, y, 48, 3, 'rgba(8,10,20,.35)')
  pen.box(x, y - 2, 40, 5, 9, '#d8a21c')
  pen.box(x + 6, y - 5, 26, 2, 5, '#39445a')
  // Lyftarmen med tallriken.
  for (let i = 0; i < 14; i++) pen.rect(x + 16 - i, y - 8 - i / 3, 3, 3, '#d8a21c')
  pen.disc(x + 4, y - 14, 5, 2, '#59657a')
  pen.disc(x + 4, y - 15, 5, 1, STEEL)
  // Skaftet.
  for (let i = 0; i < 26; i++) pen.rect(x + 36 + i / 2, y - 9 - i, 2, 1, i > 18 ? DARK : STEEL)
  for (const wheel of [x + 2, x + 34]) {
    pen.disc(wheel + 2, y - 2, 3, 3, DARK)
    pen.rect(wheel + 2, y - 2, 1, 1, STEEL)
  }
}

/** Det som rullar runt mellan bänken och lyften. */
export const trolley: FurnitureGroup = {
  things: ({ colors: { cabinet } }) => [
    stillThing(203, { x: 388, y: 144, width: 66, height: 64 }, (pen) => cart(pen, cabinet)),
    stillThing(221, { x: 432, y: 182, width: 64, height: 46 }, jack),
  ],
}
