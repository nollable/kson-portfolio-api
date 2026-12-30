import type { Pen } from '../pen'
import type { FurnitureGroup } from './group'

const CENTER = { x: 546, y: 36 }
const DARK = '#1b2230'

function disc(pen: Pen, radius: number, color: string) {
  for (let y = -radius; y <= radius; y++) {
    const half = Math.floor(Math.sqrt(radius ** 2 - y ** 2))
    pen.rect(CENTER.x - half, CENTER.y + y, half * 2 + 1, 1, color)
  }
}

/** turns är hur många varv visaren har gått. */
function hand(pen: Pen, turns: number, length: number, color: string) {
  const angle = turns * 2 * Math.PI
  for (let i = 0; i < length; i++) {
    pen.rect(CENTER.x + Math.sin(angle) * i, CENTER.y - Math.cos(angle) * i, 1, 1, color)
  }
}

/** Klockan på väggen, som går rätt hos besökaren. */
export const clock: FurnitureGroup = {
  background(pen) {
    disc(pen, 15, DARK)
    disc(pen, 12, '#eef2f8')
  },
  things: () => [{
    y: 0,
    draw(pen) {
      const now = new Date()
      const minutes = now.getMinutes() / 60
      hand(pen, (now.getHours() + minutes) / 12, 7, DARK)
      hand(pen, minutes, 11, DARK)
      hand(pen, now.getSeconds() / 60, 10, '#e23a22')
    },
  }],
}
