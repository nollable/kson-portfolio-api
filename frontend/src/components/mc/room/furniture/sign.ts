import type { FurnitureGroup } from './group'

const TEXT = 'KSON MC'
const AT = { x: 303, y: 6 }
const SIZE = 3

/** Neonskylten ovanför verktygstavlan. */
export const sign: FurnitureGroup = {
  pools: ({ style, colors }) => (style === 'NEON'
    ? [{ x: 362, y: 90, radiusX: 300, radiusY: 130, color: colors.accent, strength: 0.75 }]
    : [{ x: 362, y: 90, radiusX: 140, radiusY: 50, color: colors.accent, strength: 0.5 }]),
  glow(pen, { colors: { accent } }) {
    pen.faded(0.35, () => pen.word(TEXT, AT.x + 1, AT.y + 1, SIZE, accent))
    pen.word(TEXT, AT.x, AT.y, SIZE, '#ffffff')
    pen.faded(0.55, () => pen.word(TEXT, AT.x, AT.y, SIZE, accent))
  },
}
