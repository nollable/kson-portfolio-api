import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

function shelf(pen: Pen) {
  pen.box(18, 140, 100, 40, 10, '#4a5670')
  pen.rect(21, 103, 94, 16, '#252d3f')
  pen.rect(21, 122, 94, 16, '#252d3f')
  for (const [i, color] of ['#e23a22', '#f2c14a', '#4f8fe0', '#5fbf7a', '#e07a2c'].entries()) {
    const x = 26 + i * 17
    pen.rect(x, 109, 9, 10, color)
    pen.rect(x + 2, 106, 5, 3, shade(color, 0.7))
    pen.rect(x - 1, 126, 13, 9, shade(color, 0.75))
  }
}

function toolCabinet(pen: Pen, color: string) {
  pen.box(146, 144, 44, 46, 12, color)
  for (let i = 0; i < 5; i++) {
    pen.rect(149, 102 + i * 8, 38, 6, shade(color, 1.15))
    pen.rect(160, 104 + i * 8, 16, 1, '#e8edf4')
  }
}

function chest(pen: Pen) {
  pen.box(452, 212, 30, 30, 10, '#3d72b8')
  pen.rect(452, 190, 30, 2, '#2c558c')
  pen.rect(452, 200, 30, 2, '#2c558c')
  pen.rect(460, 196, 12, 8, '#f2c14a')
}

/** Hyllan, verktygsskåpet, lådan och kistan. */
export const storage: FurnitureGroup = {
  things: ({ colors: { wood, cabinet } }) => [
    stillThing(150, { x: 16, y: 88, width: 118, height: 56 }, shelf),
    stillThing(151, { x: 144, y: 84, width: 64, height: 64 }, (pen) => toolCabinet(pen, cabinet)),
    stillThing(190, { x: 494, y: 168, width: 60, height: 32 }, (pen) => {
      pen.box(496, 196, 40, 14, 12, wood)
      pen.rect(496, 188, 40, 1, shade(wood, 0.6))
    }),
    stillThing(204, { x: 450, y: 170, width: 48, height: 46 }, chest),
  ],
}
