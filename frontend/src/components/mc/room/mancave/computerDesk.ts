import { type FurnitureGroup, stillThing } from '../furniture/group'
import { type Pen, shade } from '../pen'

const X = 990
const Y = 386
const DARK = '#39435a'

function desk(pen: Pen, wood: string) {
  pen.rect(X + 6, Y, 140, 4, 'rgba(8,10,20,.35)')
  pen.rect(X + 4, Y - 28, 6, 28, '#262d3d')
  pen.rect(X + 134, Y - 28, 6, 28, '#262d3d')
  // Datorn.
  pen.rect(X + 112, Y - 24, 18, 22, '#141a28')
  pen.rect(X, Y - 54, 146, 24, shade(wood, 1.2))
  pen.rect(X, Y - 30, 146, 5, shade(wood, 0.8))
  // Skärmarna.
  pen.rect(X + 14, Y - 88, 56, 34, '#0e131f')
  pen.rect(X + 17, Y - 85, 50, 28, '#12202b')
  pen.rect(X + 38, Y - 54, 8, 4, DARK)
  pen.rect(X + 30, Y - 50, 24, 2, DARK)
  pen.rect(X + 76, Y - 82, 42, 28, '#0e131f')
  pen.rect(X + 79, Y - 79, 36, 22, '#1a2740')
  pen.rect(X + 94, Y - 54, 6, 3, DARK)
  // Tangentbordet, musen och muggen.
  pen.rect(X + 26, Y - 44, 36, 8, '#23293a')
  pen.rect(X + 28, Y - 39, 32, 1, '#59657a')
  pen.rect(X + 68, Y - 43, 5, 7, '#e8edf4')
  pen.rect(X + 122, Y - 50, 7, 8, '#e8edf4')
  pen.rect(X + 129, Y - 48, 2, 4, '#e8edf4')
  // Lampan.
  pen.rect(X + 4, Y - 50, 5, 3, '#c9a24a')
  pen.rect(X + 6, Y - 74, 1, 24, '#c9a24a')
  pen.rect(X + 2, Y - 78, 11, 5, '#ffe2a0')
}

/** Kod på den ena skärmen, staplar på den andra och lampor i datorn och tangentbordet. */
function screens(pen: Pen, time: number) {
  for (let i = 0; i < 3; i++) {
    pen.rect(X + 115, Y - 20 + i * 6, 12, 4, ['#ff5fb0', '#6fc3ee', '#4ade80'][(Math.floor(time * 1.5) + i) % 3])
  }
  for (let i = 0; i < 8; i++) {
    const length = 8 + ((i * 13 + Math.floor(time * 0.7) * 7) % 32)
    pen.rect(X + 20 + (i % 3) * 3, Y - 83 + i * 3, length, 1, ['#4ade80', '#6fc3ee', '#ffd84a', '#c3cddb'][i % 4])
  }
  if (Math.floor(time * 2) % 2) pen.rect(X + 20, Y - 60, 3, 2, '#4ade80')
  for (let i = 0; i < 9; i++) {
    const height = 3 + Math.floor((Math.sin(i * 1.7 + time * 0.8) + 1) * 7)
    pen.rect(X + 81 + i * 4, Y - 58 - height, 3, height, i % 3 ? '#4f8fe0' : '#ff5fb0')
  }
  for (let i = 0; i < 8; i++) pen.rect(X + 28 + i * 4, Y - 42, 3, 1, `hsl(${Math.floor(time * 60 + i * 30) % 360} 90% 65%)`)
}

function chair(pen: Pen, accent: string) {
  const x = 1022
  const y = 411
  pen.disc(x + 13, y, 14, 3, 'rgba(8,10,20,.4)')
  pen.rect(x + 11, y - 10, 4, 8, DARK)
  pen.rect(x + 3, y - 3, 20, 2, DARK)
  pen.rect(x - 1, y - 14, 28, 5, '#1b2230')
  pen.rect(x + 1, y - 42, 24, 30, '#2b3347')
  pen.rect(x + 3, y - 44, 20, 3, '#3f4a63')
  pen.rect(x + 5, y - 40, 3, 26, accent)
  pen.rect(x + 18, y - 40, 3, 26, accent)
  pen.rect(x + 7, y - 47, 12, 5, '#2b3347')
  pen.rect(x - 4, y - 24, 4, 3, '#1b2230')
  pen.rect(x + 26, y - 24, 4, 3, '#1b2230')
}

/** Datorhörnan med stolen framför. */
export const computerDesk: FurnitureGroup = {
  things: ({ has, colors }) => (has('desk') ? [
    stillThing(384, { x: X - 2, y: Y - 90, width: 152, height: 96 }, (pen) => desk(pen, colors.wood)),
    { y: 384.1, draw: (pen, { time }) => screens(pen, time) },
    stillThing(410, { x: 1016, y: 362, width: 40, height: 54 }, (pen) => chair(pen, colors.accent)),
  ] : []),
  pools: ({ has }) => (has('desk') ? [
    { x: 1060, y: 330, radiusX: 90, radiusY: 55, color: '#6fc3ee', strength: 0.75 },
    { x: 998, y: 322, radiusX: 40, radiusY: 40, color: '#ffd98a', strength: 0.6 },
  ] : []),
}
