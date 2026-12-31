import { drawArt } from '../extras/art'
import type { Pen } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

/** Mitten av hjälmen, som ligger på den röda pallen. */
const MIDDLE = { x: 211, y: 243 }
const RADIUS = 9
const GLITTER = ['#8f9aac', '#b4bdc9', '#d8dfe9', '#f4f8fd', '#a3aebf', '#c8d0db']
/** Var glittret blinkar, räknat från mitten. */
const SPARKLES = [[4, -6], [7, 0], [1, -8], [5, 4], [8, -3], [3, 6]]

/** Spegelvisiret: himmel upptill, ett hus i mitten och marken nertill. */
const VISOR = [
  '...ccccc....', '..cllllllc..', '.cllwwlllllc', '.cllwlllhhlc', 'cllllhhhhhgc', 'cklhhhyhhggc', 'ckkkhhhhgggc', 'ckkkkkkkkkgc', '.ckkddddkkc.', '..cckkkkcc..',
]
const REFLECTION = { c: '#e8eef6', l: '#a9c0da', w: '#f1f6fc', h: '#7a5138', y: '#ffe2a0', g: '#3c4a5c', k: '#141a26', d: '#2f3a4c' }

function helmet(pen: Pen) {
  const { x, y } = MIDDLE
  for (let dy = -RADIUS; dy <= RADIUS - 1; dy++) {
    const half = Math.floor(Math.sqrt((RADIUS + 0.4) ** 2 - Math.min(dy, 2) ** 2)) - (dy > 6 ? dy - 6 : 0)
    for (let dx = -half; dx <= half; dx++) {
      // Glittret: varje pixel får en egen gråton, men alltid samma.
      const grain = GLITTER[Math.abs(dx * 7 + dy * 13 + dx * dy * 5) % GLITTER.length]
      pen.rect(x + dx, y + dy, 1, 1, dx > half - 2 || dy > 5 ? '#77839a' : grain)
    }
  }
  pen.rect(x - 7, y + RADIUS - 1, 15, 1, '#1b2230')
  drawArt(pen, VISOR, REFLECTION, x - 11, y - 5)
  // Tryckknapparna som håller visiret.
  pen.rect(x - 6, y - 6, 1, 1, '#39445a')
  pen.rect(x + 1, y - 4, 1, 1, '#39445a')
}

/** Den glittriga hjälmen med spegelvisir. */
export const helmetGroup: FurnitureGroup = {
  things: () => [
    stillThing(262.4, { x: MIDDLE.x - 14, y: MIDDLE.y - 12, width: 28, height: 24 }, helmet),
    {
      y: 262.5,
      draw(pen, { time }) {
        SPARKLES.forEach(([dx, dy], i) => {
          const light = Math.sin(time * 2.2 + i * 2.1)
          if (light < 0.55) return
          const x = MIDDLE.x + dx
          const y = MIDDLE.y + dy
          pen.rect(x, y, 1, 1, '#ffffff')
          if (light < 0.88) return
          pen.rect(x - 1, y, 3, 1, '#ffffff')
          pen.rect(x, y - 1, 1, 3, '#ffffff')
        })
      },
    },
  ],
}
