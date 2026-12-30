import { FLOOR_SPOTS, FLOOR_Y, MANCAVE_X, ROOM, SPOTS, TURNTABLE } from '../measures'
import { type Pen, shade } from '../pen'
import type { Palette } from '../styles'
import type { FurnitureGroup } from './group'

function brickWall(pen: Pen, { wall, wallShade }: Palette) {
  const lighter = shade(wall, 1.1)
  for (let y = 0; y < FLOOR_Y; y += 8) {
    for (let x = ((y / 8) % 2) * 8 - 8; x < ROOM.width; x += 16) {
      pen.rect(x, y, 15, 7, (x * 7 + y * 13) % 5 ? wall : lighter)
      pen.rect(x + 15, y, 1, 7, wallShade)
      pen.rect(x, y + 7, 16, 1, wallShade)
    }
  }
}

function panelWall(pen: Pen, { wallShade, accent }: Palette) {
  for (let x = 0; x < ROOM.width; x += 24) pen.rect(x, 0, 1, FLOOR_Y, wallShade)
  pen.rect(0, 96, ROOM.width, 36, wallShade)
  pen.rect(0, 95, ROOM.width, 1, accent)
}

function concreteFloor(pen: Pen, { floor, floorLine }: Palette) {
  const depth = ROOM.height - FLOOR_Y
  pen.rect(0, FLOOR_Y, ROOM.width, depth, floor)
  for (let y = FLOOR_Y; y < ROOM.height; y += 32) pen.rect(0, y, ROOM.width, 1, floorLine)
  for (let x = -320; x < ROOM.width; x += 64) {
    for (let i = 0; i < depth; i++) pen.rect(x + i, ROOM.height - i, 1, 1, floorLine)
  }
  // Oljefläckar.
  for (const [x, y, radius] of [[250, 300, 26], [470, 250, 18], [215, 392, 14]]) {
    pen.ellipse(x, y, radius, radius / 4, 'rgba(20,22,34,.22)')
  }
}

/** Mancavens golv. Möblerna där har egna grupper. */
function woodFloor(pen: Pen, { wood }: Palette) {
  const joint = shade(wood, 0.7)
  const planks = [shade(wood, 1.02), shade(wood, 0.94)]
  for (let row = 0; row < ROOM.height - FLOOR_Y; row++) {
    const y = ROOM.height - 1 - row
    const x = MANCAVE_X + Math.floor(row * 0.12)
    pen.rect(x, y, ROOM.width - x, 1, row % 14 ? planks[Math.floor(row / 14) % 2] : joint)
    pen.rect(x - 3, y, 3, 1, '#aab6c6')
  }
  for (let plank = 0; plank < 21; plank++) {
    for (let x = (plank % 3) * 47; x < 420; x += 141) pen.rect(760 + x, ROOM.height - 14 - plank * 14, 1, 13, joint)
  }
}

function spotLines(pen: Pen, { paint }: Palette) {
  for (const name of FLOOR_SPOTS) {
    const { x, y } = SPOTS[name]
    for (let i = 0; i < 34; i++) {
      pen.rect(x - 10 + i, y + 8 - i, 2, 1, paint)
      pen.rect(x + 120 + i, y + 8 - i, 2, 1, paint)
    }
    pen.rect(x - 10, y + 8, 130, 2, paint)
  }
}

function turntable(pen: Pen, { accent }: Palette) {
  const { x, y } = TURNTABLE
  pen.ellipse(x, y + 5, 90, 28, 'rgba(8,10,20,.45)')
  pen.ellipse(x, y + 3, 88, 26, '#2a3245')
  pen.ellipse(x, y, 88, 26, '#8b98ae')
  pen.ellipse(x, y, 82, 23, '#78859c')
  pen.ellipse(x, y, 60, 16, '#828fa6')
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI) / 10
    pen.rect(x + Math.cos(angle) * 85 - 1, y + Math.sin(angle) * 24.5 - 1, 3, 2, i % 2 ? accent : '#39435a')
  }
}

/** Väggen, golvet, platsernas linjer och vridplattan. */
export const shell: FurnitureGroup = {
  background(pen, { style, colors }) {
    pen.rect(0, 0, ROOM.width, FLOOR_Y, colors.wall)
    if (style === 'BRICK') brickWall(pen, colors)
    else panelWall(pen, colors)
    pen.rect(0, FLOOR_Y - 4, ROOM.width, 4, shade(colors.wallShade, 0.6))
    concreteFloor(pen, colors)
    woodFloor(pen, colors)
    spotLines(pen, colors)
    turntable(pen, colors)
  },
}
