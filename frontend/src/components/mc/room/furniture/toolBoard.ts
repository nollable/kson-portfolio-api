import type { FurnitureGroup } from './group'

const STEEL = '#aab6c6'
const BOARD = '#39322c'

/** Verktygstavlan ovanför mekbänken. */
export const toolBoard: FurnitureGroup = {
  background(pen, { colors: { wood } }) {
    pen.rect(290, 24, 146, 58, BOARD)
    pen.rect(290, 24, 146, 2, wood)
    pen.rect(290, 80, 146, 2, wood)
    pen.rect(290, 24, 2, 58, wood)
    pen.rect(434, 24, 2, 58, wood)
    for (let x = 298; x < 432; x += 6) {
      for (let y = 30; y < 78; y += 6) pen.rect(x, y, 1, 1, '#2a241f')
    }
    // Blocknycklar, den längsta först.
    for (let i = 0; i < 5; i++) {
      const x = 300 + i * 9
      const length = 34 - i * 4
      pen.rect(x, 32, 5, 4, STEEL)
      pen.rect(x + 1, 36, 3, length - 8, '#8593a8')
      pen.rect(x, 28 + length, 5, 4, STEEL)
      pen.rect(x + 2, 30 + length, 1, 2, BOARD)
    }
    // Skruvmejslar.
    for (const [i, color] of ['#e23a22', '#f2c14a', '#4f8fe0'].entries()) {
      pen.rect(350 + i * 9, 32, 5, 12, color)
      pen.rect(351 + i * 9, 44, 2, 16, STEEL)
    }
    // Hammare.
    pen.rect(384, 32, 16, 7, STEEL)
    pen.rect(390, 39, 4, 30, '#8a5234')
    // Bågfil.
    pen.rect(408, 32, 2, 34, '#d8dee8')
    pen.rect(406, 60, 14, 6, '#e07a2c')
    pen.rect(410, 32, 8, 2, '#d8dee8')
  },
}
