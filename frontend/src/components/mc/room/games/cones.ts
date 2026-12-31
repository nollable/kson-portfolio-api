import type { Feel } from './feel'

/** ready: ingen har börjat. over: hojen har kört på en kon. */
export type Phase = 'ready' | 'running' | 'over'

export interface Cone {
  x: number
  passed: boolean
}

/** Allt i en omgång KONtrollförlust. Vägen är 320 pixlar bred och hojen står still på BIKE_X. */
export interface ConeRun {
  phase: Phase
  seconds: number
  /** Hojens höjd över vägen, och farten uppåt. */
  height: number
  climb: number
  cones: Cone[]
  /** Sekunder till nästa kon. */
  nextCone: number
  score: number
  /** Hur långt vägen har rullat. */
  distance: number
}

export const SCREEN = { width: 320, height: 180 }
export const BIKE_X = 62.5
const START_X = 330
const JUMP = 230
const GRAVITY = 620
/** Lägre än så tar hojen i konen. */
const CONE_HEIGHT = 15
/** Konen är passerad när hela hojen är förbi. */
const PASSED_X = 34

export const NEW_RUN: ConeRun = { phase: 'ready', seconds: 0, height: 0, climb: 0, cones: [], nextCone: 1, score: 0, distance: 0 }

/** Pixlar per sekund. Det går fortare ju längre man kör. */
export const speedOf = ({ seconds }: ConeRun, { speed }: Feel): number => (120 + seconds * 4) * speed

/** Startar en omgång, eller hoppar om hojen står på vägen. */
export function hop(run: ConeRun, { jump }: Feel): ConeRun {
  if (run.phase !== 'running') return { ...NEW_RUN, phase: 'running' }
  return run.height === 0 ? { ...run, climb: JUMP * jump } : run
}

/** Om hojen skulle ta i konen. */
const hits = (x: number, height: number, half: number): boolean =>
  x > BIKE_X - half && x < BIKE_X + half && height < CONE_HEIGHT

/** Kör omgången seconds framåt. */
export function stepCones(run: ConeRun, seconds: number, feel: Feel, random: () => number = Math.random): ConeRun {
  if (run.phase !== 'running') return run
  const climb = run.climb - GRAVITY * seconds
  const height = Math.max(0, run.height + climb * seconds)
  const moved = speedOf(run, feel) * seconds
  const cones = run.cones.map(({ x, passed }) => ({ x: x - moved, passed: passed || x - moved < PASSED_X }))
  let nextCone = run.nextCone - seconds
  if (nextCone < 0) {
    cones.push({ x: START_X, passed: false })
    nextCone = 0.95 + random() * 1.1
  }
  return {
    phase: cones.some(({ x }) => hits(x, height, feel.half)) ? 'over' : 'running',
    seconds: run.seconds + seconds,
    height,
    climb: height === 0 ? 0 : climb,
    cones: cones.filter(({ x }) => x > -20),
    nextCone,
    score: run.score + cones.filter(({ passed }, i) => passed && !run.cones[i]?.passed).length,
    distance: run.distance + moved,
  }
}
