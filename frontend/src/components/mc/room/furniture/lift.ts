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
    stillThing(262, { x: 194, y: 248, width: 36, height: 24 }, (pen) => {
      pen.box(196, 262, 18, 3, 8, '#23293a')
      pen.rect(198, 262, 2, 8, '#8593a8')
      pen.rect(212, 262, 2, 8, '#8593a8')
    }),
  ],
}
