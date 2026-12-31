import type { Phase } from './cones'

export type Direction = 'left' | 'up' | 'down' | 'right'
export interface Cell { x: number; y: number }

/** Allt i en omgång Luftslangen. */
export interface SnakeRun {
  phase: Phase
  /** Rutorna slangen ligger på, med munstycket först. */
  body: Cell[]
  direction: Direction
  /** Svängar som väntar på sin tur, så att två snabba tryck räknas. */
  turns: Direction[]
  /** null när slangen fyller hela planen. */
  nut: Cell | null
  score: number
  /** Sekunder sedan slangen flyttade sig. */
  waited: number
}

export const GRID = { width: 20, height: 12 }
const MOVES: Record<Direction, Cell> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } }
const MOST_TURNS = 3

const same = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y

/** En ledig ruta. */
function placeNut(body: Cell[], random: () => number): Cell | null {
  const free = Array.from({ length: GRID.width * GRID.height }, (_, i) => ({ x: i % GRID.width, y: Math.floor(i / GRID.width) }))
    .filter((cell) => !body.some((part) => same(part, cell)))
  return free[Math.floor(random() * free.length)] ?? null
}

export function newSnake(random: () => number = Math.random): SnakeRun {
  const body = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }]
  return { phase: 'ready', body, direction: 'right', turns: [], nut: placeNut(body, random), score: 0, waited: 0 }
}

/** Svänger, och börjar en omgång om ingen pågår. Slangen kan inte vända rakt bakåt. */
export function turnSnake(before: SnakeRun, direction: Direction, random: () => number = Math.random): SnakeRun {
  const run: SnakeRun = before.phase === 'running' ? before : { ...newSnake(random), phase: 'running' }
  const now = MOVES[run.turns.at(-1) ?? run.direction]
  const next = MOVES[direction]
  const sameLine = now.x === 0 ? next.x === 0 : next.y === 0
  return sameLine || run.turns.length === MOST_TURNS ? run : { ...run, turns: [...run.turns, direction] }
}

/** Sekunder mellan flyttarna. Fler muttrar går fortare. */
const pace = (score: number): number => Math.max(0.07, 0.15 - score * 0.003)

/** Kör seconds framåt. Vid kanten kommer slangen in på andra sidan. */
export function stepSnake(run: SnakeRun, seconds: number, random: () => number = Math.random): SnakeRun {
  if (run.phase !== 'running') return run
  const waited = run.waited + seconds
  if (waited < pace(run.score)) return { ...run, waited }
  const [direction = run.direction, ...turns] = run.turns
  const move = MOVES[direction]
  const head = { x: (run.body[0].x + move.x + GRID.width) % GRID.width, y: (run.body[0].y + move.y + GRID.height) % GRID.height }
  const next: SnakeRun = { ...run, direction, turns, waited: 0 }
  const eats = run.nut !== null && same(head, run.nut)
  // Sista biten flyttar undan, så dit får man köra.
  const rest = eats ? run.body : run.body.slice(0, -1)
  if (rest.some((part) => same(part, head))) return { ...next, phase: 'over' }
  const body = [head, ...rest]
  if (!eats) return { ...next, body }
  const nut = placeNut(body, random)
  return { ...next, body, nut, score: run.score + 1, phase: nut ? 'running' : 'over' }
}
