import { type FurnitureGroup, stillThing } from './group'

/** Lyften, och pallen bredvid. */
export const lift: FurnitureGroup = {
  things: ({ colors: { cabinet } }) => [
    stillThing(225, { x: 206, y: 196, width: 146, height: 40 }, (pen) => {
      pen.rect(212, 228, 124, 5, 'rgba(8,10,20,.35)')
      pen.box(228, 230, 90, 5, 16, '#3a465b')
      pen.box(208, 220, 124, 5, 16, cabinet)
      pen.rect(208, 215, 124, 1, '#ffffff55')
    }),
    stillThing(262, { x: 194, y: 246, width: 36, height: 28 }, (pen) => {
      // En rund pall på hjul.
      pen.ellipse(211, 268, 13, 3, 'rgba(8,10,20,.35)')
      for (const [x, y] of [[201, 266], [219, 266], [210, 269]]) {
        pen.rect(Math.min(x, 210), y - 3, Math.abs(x - 210) + 2, 1, '#8593a8')
        pen.rect(x, y - 2, 3, 3, '#1b2230')
      }
      pen.rect(210, 256, 2, 9, '#aab6c6')
      pen.disc(211, 255, 10, 3, '#8e2f2a')
      pen.disc(211, 253, 10, 3, '#c93a32')
      pen.disc(209, 252, 5, 1, '#e8695f')
    }),
  ],
}
