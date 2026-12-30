import { type FurnitureGroup, stillThing } from '../furniture/group'
import { type Pen, shade } from '../pen'

const LEATHER = '#a35c38'
const CREAM = '#d8c7a4'
const leather = (factor: number) => shade(LEATHER, factor)

function rug(pen: Pen, color: string) {
  pen.rect(786, 180, 268, 126, shade(color, 0.45))
  pen.rect(790, 183, 260, 120, shade(color, 0.62))
  pen.rect(796, 188, 248, 2, CREAM)
  pen.rect(796, 296, 248, 2, CREAM)
  pen.rect(796, 188, 2, 110, CREAM)
  pen.rect(1042, 188, 2, 110, CREAM)
  pen.rect(804, 195, 232, 96, shade(color, 0.75))
  // Fransarna.
  for (let i = 0; i < 43; i++) {
    pen.rect(788 + i * 6.2, 177, 2, 3, CREAM)
    pen.rect(788 + i * 6.2, 306, 2, 3, CREAM)
  }
}

/** Bordet med pizza, två burkar och fjärrkontrollen. */
function table(pen: Pen, wood: string) {
  pen.frontBox(880, 228, 80, 7, 24, wood)
  pen.rect(886, 226, 4, 8, shade(wood, 0.6))
  pen.rect(950, 226, 4, 8, shade(wood, 0.6))
  pen.disc(904, 208, 11, 5, '#eadfc8')
  pen.disc(904, 207, 9, 4, '#f2c14a')
  for (const [x, y] of [[899, 206], [905, 208], [908, 205], [902, 209]]) pen.rect(x, y, 2, 1, '#c93a32')
  pen.rect(930, 202, 6, 8, '#c93a32')
  pen.rect(930, 202, 6, 1, '#fff')
  pen.rect(940, 206, 6, 8, '#4f8fe0')
  pen.rect(940, 206, 6, 1, '#fff')
  pen.rect(921, 214, 12, 4, '#1b2230')
  pen.rect(923, 215, 2, 1, '#4ade80')
  pen.rect(929, 215, 2, 1, '#e23a22')
}

function backCushion(pen: Pen, x: number, y: number, width: number, height: number) {
  pen.rect(x, y, width, height, leather(1.12))
  pen.rect(x, y, width, 2, leather(1.4))
  pen.rect(x, y + height - 2, width, 2, leather(0.8))
  pen.rect(x, y, 1, 1, leather(0.6))
  pen.rect(x + width - 1, y, 1, 1, leather(0.6))
}

/** Tresitssoffan med ryggen mot oss, mitt för tv:n. */
function sofa(pen: Pen, accentCushion: string) {
  const x = 844
  const y = 310
  const width = 152
  pen.rect(x + 4, y, width - 4, 4, 'rgba(8,10,20,.4)')
  for (const leg of [x + 6, x + width - 11]) pen.rect(leg, y - 3, 5, 6, '#2a1a12')
  pen.rect(x + 10, y - 60, width - 20, 32, leather(0.7))
  for (let i = 0; i < 3; i++) backCushion(pen, x + 13 + i * 42.6, y - 60, 41, 26)
  // Kuddarna.
  pen.rect(x + 17, y - 52, 18, 15, CREAM)
  pen.rect(x + 19, y - 50, 14, 11, accentCushion)
  pen.rect(x + width - 36, y - 52, 18, 15, '#3f7f8a')
  pen.rect(x + width - 36, y - 52, 18, 2, '#6fb0ba')
  // Armstöden.
  for (const arm of [x, x + width - 14]) {
    pen.rect(arm + 1, y - 62, 12, 1, leather(1.3))
    pen.rect(arm, y - 61, 14, 42, leather(1.3))
    pen.rect(arm + 2, y - 59, 2, 38, leather(1.5))
    pen.rect(arm, y - 20, 14, 17, leather(0.85))
    pen.rect(arm + 13, y - 61, 1, 58, leather(0.65))
  }
  // Ryggen.
  pen.rect(x + 8, y - 38, width - 16, 1, leather(1.4))
  pen.rect(x + 6, y - 37, width - 12, 9, leather(1.38))
  pen.rect(x + 6, y - 28, width - 12, 25, LEATHER)
  pen.rect(x + 6, y - 28, width - 12, 1, leather(0.75))
  for (const seam of [1, 2]) pen.rect(x + 6 + seam * 46.6, y - 37, 1, 34, leather(0.7))
  pen.rect(x + 6, y - 5, width - 12, 2, leather(0.6))
  // Filten.
  pen.rect(x + 92, y - 39, 30, 11, '#e8dcc0')
  pen.rect(x + 92, y - 28, 30, 19, CREAM)
  for (let i = 0; i < 4; i++) pen.rect(x + 92, y - 36 + i * 7, 30, 2, '#c93a32')
  for (let i = 0; i < 8; i++) pen.rect(x + 92 + i * 4, y - 9, 1, 3, '#e8dcc0')
}

/** Fåtöljen till vänster tittar åt höger, och den till höger är spegelvänd. */
function armchair(pen: Pen, x: number, facing: 1 | -1) {
  const y = 250
  const part = (from: number, top: number, width: number, height: number, color: string) =>
    pen.rect(facing === 1 ? x + from : x + 40 - from - width, top, width, height, color)
  pen.rect(x + 2, y, 38, 3, 'rgba(8,10,20,.35)')
  part(8, y - 34, 30, 24, leather(1.12))
  part(8, y - 34, 30, 2, leather(1.4))
  part(36, y - 32, 2, 22, leather(0.85))
  part(4, y - 42, 34, 9, leather(1.3))
  part(4, y - 34, 34, 1, leather(0.7))
  part(4, y - 14, 34, 7, leather(1.3))
  part(4, y - 7, 34, 7, leather(0.85))
  part(0, y - 43, 9, 33, leather(1.4))
  part(0, y - 10, 9, 10, leather(0.8))
  part(12, y - 30, 9, 14, CREAM)
}

function floorLamp(pen: Pen) {
  pen.disc(772, 312, 9, 3, '#1b2230')
  pen.rect(771, 244, 2, 68, '#c9a24a')
  for (let row = 0; row < 16; row++) pen.rect(766 - row * 0.45, 230 + row, 13 + row * 0.9, 1, '#ffe2a0')
}

/** Mattan, bordet, soffan, fåtöljerna och golvlampan. Hör ihop med tv:n. */
export const lounge: FurnitureGroup = {
  background(pen, { has, colors }) {
    if (has('sofa')) rug(pen, colors.cabinet)
  },
  things: ({ has, colors }) => (has('sofa') ? [
    stillThing(228, { x: 878, y: 194, width: 86, height: 42 }, (pen) => table(pen, colors.wood)),
    stillThing(250, { x: 796, y: 204, width: 46, height: 52 }, (pen) => armchair(pen, 798, 1)),
    stillThing(250, { x: 1000, y: 204, width: 46, height: 52 }, (pen) => armchair(pen, 1002, -1)),
    stillThing(308, { x: 842, y: 246, width: 158, height: 70 }, (pen) => sofa(pen, colors.cabinet)),
    stillThing(312, { x: 756, y: 228, width: 32, height: 90 }, floorLamp),
  ] : []),
  pools: ({ has }) => (has('sofa') ? [
    { x: 772, y: 250, radiusX: 85, radiusY: 75, color: '#ffc25a', strength: 0.85 },
    { x: 920, y: 250, radiusX: 170, radiusY: 80, color: '#ffbf73', strength: 0.4 },
  ] : []),
}
