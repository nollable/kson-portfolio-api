import { type FurnitureGroup, stillThing } from '../furniture/group'

/** Serverracket med lampor som blinkar. */
export const rack: FurnitureGroup = {
  things: ({ has }) => (has('rack') ? [
    stillThing(151, { x: 754, y: 98, width: 40, height: 58 }, (pen) => {
      pen.frontBox(756, 152, 34, 44, 8, '#262d3d')
      for (let i = 0; i < 6; i++) {
        pen.rect(759, 110 + i * 7, 28, 5, '#3b475c')
        pen.rect(773, 112 + i * 7, 10, 1, '#59657a')
      }
    }),
    {
      y: 151.1,
      draw(pen, { time }) {
        for (let i = 0; i < 6; i++) {
          pen.rect(761, 112 + i * 7, 2, 1, Math.floor(time * 5 + i * 3) % 4 ? '#4ade80' : '#1d5a38')
          pen.rect(765, 112 + i * 7, 2, 1, Math.floor(time * 9 + i * 7) % 5 ? '#f2c14a' : '#6b4a12')
        }
      },
    },
  ] : []),
}
