import { type FurnitureGroup, stillThing } from './group'

/** Tre däck i en hög. */
export const tyres: FurnitureGroup = {
  things: () => [
    stillThing(152, { x: 602, y: 112, width: 46, height: 40 }, (pen) => {
      for (let i = 0; i < 3; i++) {
        const y = 150 - i * 9
        for (let z = 0; z < 9; z++) {
          const inset = z % 8 ? 0 : 2
          pen.rect(604 + inset, y - z, 42 - inset * 2, 1, z % 4 === 2 ? '#3b475c' : '#262d3d')
        }
      }
      pen.ellipse(625, 122, 21, 8, '#323c50')
      pen.ellipse(625, 122, 11, 4, '#141a28')
    }),
  ],
}
