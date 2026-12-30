import type { Wheels } from '../../../../api/types'
import { SPRITE } from '../../garage/stage'
import { TURNTABLE } from '../measures'
import type { Pen } from '../pen'

const SPOKES = 5

/** Ekrar som snurrar, ovanpå hjulen i pixelbilden. x och y är bildens övre vänstra hörn i rummet. */
export function drawSpokes(pen: Pen, wheels: Wheels, turn: number, x: number, y: number, facing: 1 | -1): void {
  const { rearX, rearY, frontX, frontY, radius } = wheels
  for (const [hubX, hubY] of [[rearX, rearY], [frontX, frontY]]) {
    const centerX = facing === 1 ? hubX : SPRITE.width - 1 - hubX
    for (let i = 0; i < SPOKES; i++) {
      const angle = turn + (i * 2 * Math.PI) / SPOKES
      for (let r = 3; r < radius - 1; r++) {
        pen.rect(x + centerX + Math.cos(angle) * r * facing, y + hubY + Math.sin(angle) * r, 1, 1, '#dfe6f0')
      }
    }
  }
}

/** Lamporna runt vridplattan när en hoj är vald. Var fjärde lyser, och de vandrar runt. */
export function drawTurntableLights(pen: Pen, time: number, accent: string): void {
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI) / 10
    const lit = (Math.floor(time * 6) + i) % 4 === 0
    pen.rect(TURNTABLE.x + Math.cos(angle) * 85 - 1, TURNTABLE.y + Math.sin(angle) * 24.5 - 1, 3, 2, lit ? accent : '#39435a')
  }
}
