import { type FurnitureGroup, stillThing, type Thing } from '../furniture/group'
import { type Pen, shade } from '../pen'

function cabinet(pen: Pen, x: number, color: string) {
  pen.rect(x + 2, 160, 38, 3, 'rgba(8,10,20,.35)')
  pen.rect(x, 100, 38, 60, color)
  pen.rect(x, 100, 3, 60, shade(color, 0.65))
  pen.rect(x + 35, 100, 3, 60, shade(color, 0.65))
  pen.rect(x, 96, 38, 4, shade(color, 1.3))
  // Skylten.
  pen.rect(x + 3, 101, 32, 8, '#ffe9a8')
  for (let i = 0; i < 5; i++) pen.rect(x + 7 + i * 5, 103, 3, 4, color)
  pen.rect(x + 5, 111, 28, 21, '#0e131f')
}

/** Spaken, knapparna och myntinkastet. Spaken går upp framför skärmen. */
function controls(pen: Pen, x: number, color: string) {
  pen.rect(x - 1, 134, 40, 7, shade(color, 1.35))
  pen.rect(x + 8, 131, 2, 5, '#1b2230')
  pen.rect(x + 7, 129, 4, 3, '#e23a22')
  pen.rect(x + 20, 136, 3, 2, '#ffd84a')
  pen.rect(x + 26, 136, 3, 2, '#4ade80')
  pen.rect(x + 13, 148, 12, 8, shade(color, 0.55))
  pen.rect(x + 16, 151, 2, 3, '#ffd84a')
}

function snakeScreen(pen: Pen, x: number, time: number) {
  for (let i = 0; i < 7; i++) {
    const angle = (time * 5 - i) * 0.6
    pen.rect(x + 18 + Math.cos(angle) * 9, 121 + Math.sin(angle) * 6, 3, 3, i ? '#4ade80' : '#d9ffe6')
  }
  pen.rect(x + 18, 120, 3, 3, '#f2c14a')
}

function shooterScreen(pen: Pen, x: number, time: number) {
  const sway = Math.floor(Math.sin(time * 2) * 2)
  for (let i = 0; i < 9; i++) {
    const row = Math.floor(i / 3)
    pen.rect(x + 8 + (i % 3) * 8 + sway, 113 + row * 4, 4, 2, ['#ff5fb0', '#ffd84a', '#4ade80'][row])
  }
  pen.rect(x + 17 + Math.sin(time * 1.7) * 8, 128, 5, 2, '#fff')
  pen.rect(x + 19, 124 - ((time * 20) % 8), 1, 3, '#fff')
}

function machine(x: number, color: string, screen: (pen: Pen, x: number, time: number) => void): Thing[] {
  return [
    stillThing(158, { x: x - 2, y: 94, width: 44, height: 72 }, (pen) => {
      cabinet(pen, x, color)
      controls(pen, x, color)
    }),
    {
      y: 158.1,
      draw: (pen, { time }) => pen.inside(x + 5, 111, 28, 18, () => screen(pen, x, time)),
    },
  ]
}

const RED = '#c93a32'
const BLUE = '#3d72b8'

/** Två arkadmaskiner. */
export const arcade: FurnitureGroup = {
  things: ({ has }) => (has('arcade')
    ? [...machine(1044, RED, snakeScreen), ...machine(1088, BLUE, shooterScreen)]
    : []),
  pools: ({ has }) => (has('arcade') ? [
    { x: 1063, y: 130, radiusX: 34, radiusY: 40, color: '#ff7a6a', strength: 0.6 },
    { x: 1107, y: 130, radiusX: 34, radiusY: 40, color: '#7ab4ff', strength: 0.6 },
  ] : []),
}
