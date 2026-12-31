import { type FurnitureGroup, stillThing } from '../furniture/group'

/** Krukväxten på gränsen till garaget. Den står alltid kvar. */
export const plant: FurnitureGroup = {
  things: () => [stillThing(196, { x: 720, y: 142, width: 80, height: 58 }, (pen) => {
    pen.frontBox(752, 196, 16, 12, 4, '#c9603a')
    for (let leaf = 0; leaf < 11; leaf++) {
      const angle = -1.1 + leaf * 0.22
      for (let k = 0; k < 34; k++) {
        // Bladen böjer sig neråt mot spetsen.
        const droop = k * k * 0.014
        pen.rect(760 + Math.sin(angle) * k, 181 - Math.cos(angle) * k + droop, 2, 1, leaf % 2 ? '#3f8a4a' : '#5fbf7a')
      }
    }
  })],
}
