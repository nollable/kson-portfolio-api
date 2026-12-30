import type { Lamp } from '../../../api/types'

/** Platsen en hoj står på, i pixelbildens egna pixlar. Högre än bilden, så att hojen får plats på lyften. */
export const STAGE = { width: 120, height: 74 }
export const SPRITE = { width: 120, height: 64 }
/** Så högt över golvet lyften håller hojen. */
export const LIFT_HEIGHT = 9

/** Var pixelbildens överkant hamnar på platsen. */
export const spriteTop = (onLift: boolean): number => STAGE.height - SPRITE.height - (onLift ? LIFT_HEIGHT : 0)

/** Strålkastaren och ljuskäglan framför den, som banor på platsen. Hojarna tittar åt höger. */
export function headlight({ x, y, w, h }: Lamp, onLift: boolean): { lamp: string; beam: string } {
  const top = y + spriteTop(onLift)
  const front = x + w
  return {
    lamp: `M${x} ${top}h${w}v${h}h-${w}z`,
    beam: `M${front} ${top}L${STAGE.width} ${top - 8}V${top + h + 18}L${front} ${top + h}z`,
  }
}
