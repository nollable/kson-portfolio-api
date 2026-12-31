import { FLOOR_SPOTS, FLOOR_Y, MANCAVE_X, ROOM, SOLD_SPOTS, SPOTS, TURNTABLE } from '../measures'
import { type Pen, shade } from '../pen'
import type { Palette } from '../styles'
import type { FurnitureGroup } from './group'

function brickWall(pen: Pen, { wall, wallShade }: Palette) {
  const lighter = shade(wall, 1.1)
  for (let y = 0; y < FLOOR_Y; y += 8) {
    for (let x = ((y / 8) % 2) * 8 - 8 - 336; x < ROOM.right; x += 16) {
      pen.rect(x, y, 15, 7, (x * 7 + y * 13) % 5 ? wall : lighter)
      pen.rect(x + 15, y, 1, 7, wallShade)
      pen.rect(x, y + 7, 16, 1, wallShade)
    }
  }
}

function panelWall(pen: Pen, { wallShade, accent }: Palette) {
  for (let x = -312; x < ROOM.right; x += 24) pen.rect(x, 0, 1, FLOOR_Y, wallShade)
  pen.rect(ROOM.left, 96, ROOM.width, 36, wallShade)
  pen.rect(ROOM.left, 95, ROOM.width, 1, accent)
}

/** En oregelbunden fläck med några droppar bredvid. */
function oilSpill(pen: Pen, x: number, y: number) {
  const color = 'rgba(16,18,30,.3)'
  for (let row = -4; row <= 4; row++) {
    const half = Math.sqrt(1 - (row / 4.6) ** 2) * 15
    const left = Math.round(half + Math.sin(row * 1.9) * 3)
    pen.rect(x - left, y + row, left + Math.round(half + Math.cos(row * 1.3) * 4), 1, color)
  }
  for (const [dx, dy, size] of [[22, 3, 3], [27, -2, 2], [-23, -3, 2], [-19, 5, 1]]) pen.rect(x + dx, y + dy, size, Math.min(size, 2), color)
  pen.rect(x - 7, y - 2, 6, 1, 'rgba(255,255,255,.12)')
}

/** Golvbrunnen. */
function drain(pen: Pen, x: number, y: number) {
  for (let i = 0; i < 9; i++) pen.rect(x + 8 - i, y + i, 22, 1, i % 8 ? '#2a3245' : '#8b98ae')
  for (let i = 1; i < 8; i++) {
    for (let k = 0; k < 22; k += 3) pen.rect(x + 8 - i + k, y + i, 1, 1, '#8b98ae')
  }
}

function concreteFloor(pen: Pen, { floor, floorLine }: Palette) {
  const depth = ROOM.height - FLOOR_Y
  pen.rect(ROOM.left, FLOOR_Y, ROOM.width, depth, floor)
  // Korn i betongen.
  const [light, dark] = [shade(floor, 1.06), shade(floor, 0.95)]
  for (let i = 0; i < 1900; i++) {
    pen.rect(ROOM.left + ((i * 397) % ROOM.width), FLOOR_Y + ((i * 211 + Math.floor(i / 7) * 13) % depth), 1 + (i % 3), 1, i % 2 ? light : dark)
  }
  // Stora gjutna plattor.
  for (const y of [FLOOR_Y + 40, FLOOR_Y + 120, FLOOR_Y + 220]) pen.rect(ROOM.left, y, ROOM.width, 1, floorLine)
  for (let x = -640; x < ROOM.right; x += 192) {
    for (let i = 0; i < depth; i++) pen.rect(x + i, ROOM.height - i, 1, 1, floorLine)
  }
  oilSpill(pen, 262, 292)
  oilSpill(pen, 498, 330)
  drain(pen, 440, 276)
}

/** Mancavens golv. Möblerna där har egna grupper. */
function woodFloor(pen: Pen, { wood }: Palette) {
  const joint = shade(wood, 0.7)
  const planks = [shade(wood, 1.02), shade(wood, 0.94)]
  for (let row = 0; row < ROOM.height - FLOOR_Y; row++) {
    const y = ROOM.height - 1 - row
    const x = MANCAVE_X + Math.floor(row * 0.12)
    pen.rect(x, y, ROOM.right - x, 1, row % 14 ? planks[Math.floor(row / 14) % 2] : joint)
    pen.rect(x - 3, y, 3, 1, '#aab6c6')
  }
  for (let plank = 0; plank < 21; plank++) {
    for (let x = (plank % 3) * 47; x < 420; x += 141) pen.rect(760 + x, ROOM.height - 14 - plank * 14, 1, 13, joint)
  }
}

function spotLines(pen: Pen, { paint }: Palette) {
  for (const { x, y } of [...FLOOR_SPOTS.map((name) => SPOTS[name]), ...SOLD_SPOTS]) {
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
    pen.rect(ROOM.left, 0, ROOM.width, FLOOR_Y, colors.wall)
    if (style === 'BRICK') brickWall(pen, colors)
    else panelWall(pen, colors)
    pen.rect(ROOM.left, FLOOR_Y - 4, ROOM.width, 4, shade(colors.wallShade, 0.6))
    concreteFloor(pen, colors)
    woodFloor(pen, colors)
    spotLines(pen, colors)
    turntable(pen, colors)
  },
}
