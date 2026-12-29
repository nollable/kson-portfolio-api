/** Figurens rörelser. Samma namn som i SiteSettingsRules i backend. Vilolägena är klasser i Figure.css, idle-namnet. */
export const IDLE_MOVES = ['bob', 'breathe', 'nod', 'still'] as const
export const CLICK_MOVES = ['pop', 'jump', 'shake', 'spin', 'wink'] as const

export type IdleMove = (typeof IDLE_MOVES)[number]
export type ClickMove = (typeof CLICK_MOVES)[number]

export interface FigureMoves {
  idle: IdleMove
  click: ClickMove
}

export const STANDARD_MOVES: FigureMoves = { idle: 'bob', click: 'pop' }

interface Move {
  frames: Keyframe[]
  duration: number
}

const transforms = (...values: string[]): Keyframe[] => values.map((transform) => ({ transform }))

/** Hoppar mellan lägena i stället för att glida, som resten av pixelgrafiken. */
const inSteps = (steps: number, frames: Keyframe[]): Keyframe[] => frames.map((frame) => ({ ...frame, easing: `steps(${steps})` }))

export const CLICK_ANIMATIONS: Record<ClickMove, Move> = {
  pop: { duration: 250, frames: inSteps(3, transforms('none', 'scale(1.06, 0.94)', 'none')) },
  jump: {
    duration: 500,
    frames: inSteps(3, transforms('none', 'scale(1.05, 0.93)', 'translateY(-16px)', 'none', 'scale(1.04, 0.96)', 'none')),
  },
  shake: {
    duration: 500,
    frames: inSteps(2, transforms('none', 'translateX(-8px)', 'translateX(8px)', 'translateX(-8px)', 'translateX(8px)', 'none')),
  },
  // Tio steg à 36 grader, så att figuren aldrig står exakt på kant och försvinner.
  spin: { duration: 600, frames: inSteps(10, transforms('rotateY(0deg)', 'rotateY(360deg)')) },
  // Själva blinkningen är ett ansikte, se useFigure. Här lutar han sig bara lite.
  wink: { duration: 700, frames: inSteps(2, transforms('none', 'rotate(2deg)', 'rotate(2deg)', 'none')) },
}

const ID = 'figure-move'

/** Spelar rörelsen från början, även när en annan redan spelas. Rör sig inte för den som har bett om mindre rörelse. */
export function playMove(figure: HTMLElement | null, move: ClickMove): void {
  if (!figure || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  figure.getAnimations().filter((animation) => animation.id === ID).forEach((animation) => animation.cancel())
  const { frames, duration } = CLICK_ANIMATIONS[move]
  figure.animate(frames, { id: ID, duration })
}
