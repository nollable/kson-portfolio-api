/** Sekunder fram, och lika många tillbaka. */
const WAY_S = 1.4
const PAUSE_S = 0.3
export const ROLL_S = 2 * WAY_S + PAUSE_S
/** Så långt fram hojen rullar, i pixelbildens pixlar. */
const DISTANCE = 80

const ease = (t: number): number => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2)

/** Hur långt fram hojen är på provturen: fram, en kort paus och tillbaka. */
export function rolledAt(seconds: number): number {
  const back = Math.max(0, seconds - WAY_S - PAUSE_S)
  const way = seconds < WAY_S ? seconds / WAY_S : 1 - back / WAY_S
  return DISTANCE * ease(Math.min(Math.max(way, 0), 1))
}
