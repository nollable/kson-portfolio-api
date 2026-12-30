import { type FurnitureGroup, stillThing } from '../furniture/group'

/** En högtalare på var sida om tv:n. */
export const speakers: FurnitureGroup = {
  things: ({ has }) => (has('speakers') ? [814, 1004] : []).map((x) => (
    stillThing(152, { x: x - 1, y: 95, width: 28, height: 62 }, (pen) => {
      pen.frontBox(x, 153, 22, 50, 6, '#2a3347')
      pen.disc(x + 11, 115, 4, 4, '#59657a')
      pen.disc(x + 11, 115, 2, 2, '#141a28')
      pen.disc(x + 11, 136, 7, 7, '#59657a')
      pen.disc(x + 11, 136, 5, 5, '#1b2230')
      pen.disc(x + 11, 136, 2, 2, '#8593a8')
    })
  )),
}
