import { BICYCLE_X } from './measures'
import type { Pen } from './pen'
import type { BikeSprite } from './thick'

const STEEL = '#8593a8'

/** El-mountainbiken på två krokar i mancaven. */
export function drawBicycle(pen: Pen, sprite: BikeSprite): void {
  for (const hook of [BICYCLE_X + 34, BICYCLE_X + 86]) {
    pen.rect(hook, 24, 3, 12, STEEL)
    pen.rect(hook - 3, 34, 9, 3, STEEL)
  }
  // Skuggan på väggen.
  pen.faded(0.25, () => pen.ctx.drawImage(sprite.right, BICYCLE_X + 6, 21))
  pen.ctx.drawImage(sprite.right, BICYCLE_X, 15)
}
