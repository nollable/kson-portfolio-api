import type { Pen } from '../pen'
import type { FurnitureGroup } from './group'

/** Ett ord i neonrör. Används även i mancaven. */
export function neonWord(pen: Pen, text: string, x: number, y: number, color: string): void {
  pen.faded(0.35, () => pen.word(text, x + 1, y + 1, 3, color))
  pen.word(text, x, y, 3, '#ffffff')
  pen.faded(0.55, () => pen.word(text, x, y, 3, color))
}

/** Neonskylten ovanför verktygstavlan. */
export const sign: FurnitureGroup = {
  pools: ({ style, colors }) => (style === 'NEON'
    ? [{ x: 362, y: 90, radiusX: 300, radiusY: 130, color: colors.accent, strength: 0.75 }]
    : [{ x: 362, y: 90, radiusX: 140, radiusY: 50, color: colors.accent, strength: 0.5 }]),
  glow: ({ colors }) => (pen) => neonWord(pen, 'KSON MC', 303, 6, colors.accent),
}
