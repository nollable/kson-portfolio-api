import type { Pen } from '../pen'
import type { ConeRun } from './cones'

/** Bilden rullar runt när den har gått length pixlar. */
const wrap = (value: number, length: number): number => ((value % length) + length) % length

function city(pen: Pen, seconds: number) {
  pen.rect(0, 0, 320, 180, '#243a63')
  pen.rect(0, 60, 320, 60, '#3f5c8c')
  pen.rect(236, 20, 22, 22, '#ffe9a8')
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 34 - seconds * 22, 408) - 34
    const top = 84 - ((i * i * 13) % 34)
    pen.rect(x, top, 30, 60, '#1b2a4a')
    pen.rect(x + 6, top + 8, 4, 4, '#ffe27a')
  }
}

function road(pen: Pen, distance: number) {
  pen.rect(0, 128, 320, 52, '#39435a')
  for (let i = 0; i < 9; i++) pen.rect(wrap(i * 44 - distance, 396) - 30, 156, 24, 3, '#e8edf4')
}

function cone(pen: Pen, x: number) {
  pen.rect(x - 6, 147, 18, 3, '#c95a18')
  pen.rect(x - 2, 140, 10, 7, '#f47b20')
  pen.rect(x, 134, 6, 6, '#eef4fb')
  pen.rect(x + 1, 128, 4, 6, '#f47b20')
}

/** Staden, vägen, hojen och konerna. bike är null tills bilden har laddats. */
export function drawCones(pen: Pen, run: ConeRun, bike: CanvasImageSource | null): void {
  city(pen, run.seconds)
  road(pen, run.distance)
  if (bike) pen.ctx.drawImage(bike, 24, Math.round(109 - run.height), 77, 41)
  for (const { x } of run.cones) cone(pen, x)
}
