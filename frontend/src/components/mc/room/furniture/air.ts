import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

function compressor(pen: Pen) {
  pen.rect(656, 150, 60, 4, 'rgba(8,10,20,.35)')
  // Tanken, ljusast upptill.
  for (let row = 0; row < 20; row++) {
    const bulge = Math.sqrt(1 - ((row - 10) / 10.5) ** 2) * 6
    pen.rect(660 - bulge, 126 + row, 48 + bulge * 2, 1, shade('#c93a32', row < 5 ? 1.3 : row > 14 ? 0.65 : 1))
  }
  pen.rect(664, 145, 6, 7, '#1b2230')
  pen.rect(696, 145, 6, 7, '#1b2230')
  // Motorn.
  pen.rect(668, 110, 18, 16, '#39435a')
  for (let i = 0; i < 4; i++) pen.rect(668, 112 + i * 4, 18, 1, '#59657a')
  // Tryckmätaren.
  pen.rect(688, 114, 14, 12, '#23293a')
  pen.rect(692, 117, 6, 6, '#eef2f8')
  pen.rect(695, 118, 1, 3, '#e23a22')
}

/** Tryckluften: vindan med slang på väggen och kompressorn på golvet. */
export const air: FurnitureGroup = {
  background(pen, { has }) {
    if (!has('air')) return
    pen.rect(522, 66, 24, 22, '#c93a32')
    for (let row = -8; row <= 8; row++) {
      const half = Math.floor(Math.sqrt(64 - row * row))
      pen.rect(534 - half, 77 + row, half * 2, 1, row % 3 ? '#3d72b8' : '#2c558c')
    }
    pen.rect(532, 75, 4, 4, '#d8dee8')
    for (let i = 0; i < 34; i++) pen.rect(545 + Math.sin(i / 7) * 4, 80 + i, 2, 1, '#3d72b8')
    pen.rect(543, 114, 10, 4, '#aab6c6')
    pen.rect(543, 118, 3, 6, '#23293a')
  },
  things: ({ has }) => (has('air') ? [stillThing(153, { x: 650, y: 108, width: 70, height: 48 }, compressor)] : []),
}
