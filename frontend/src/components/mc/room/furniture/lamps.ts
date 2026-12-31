import type { FurnitureGroup } from './group'

/** Lysrören i taket. */
export const lamps: FurnitureGroup = {
  things: () => [{
    y: 0,
    draw(pen, { power }) {
      for (let i = 0; i < 5; i++) pen.rect(120 + i * 220, 0, 90, 4, power > 0.5 ? '#fffbe6' : '#59657a')
    },
  }],
}
