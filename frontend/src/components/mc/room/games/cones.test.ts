import { describe, expect, it } from 'vitest'
import { BIKE_X, type ConeRun, hop, NEW_RUN, speedOf, stepCones } from './cones'
import { type Feel, feelOf, FEELS, STANDARD_FEEL } from './feel'

const FRAME = 1 / 60
const START = hop(NEW_RUN, STANDARD_FEEL)

/** Slumptal som är samma varje gång. */
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

/** Hoppar så att hojen är som högst mitt över konen. */
function robotJumps(run: ConeRun, feel: Feel): boolean {
  const next = run.cones.find(({ x }) => x > BIKE_X)
  const secondsToTop = (230 * feel.jump) / 620
  return next !== undefined && next.x - BIKE_X <= speedOf(run, feel) * secondsToTop
}

function robotRides(feel: Feel, seconds: number, random: () => number): ConeRun {
  let run = hop(NEW_RUN, feel)
  while (run.phase === 'running' && run.seconds < seconds) {
    if (run.height === 0 && robotJumps(run, feel)) run = hop(run, feel)
    run = stepCones(run, FRAME, feel, random)
  }
  return run
}

describe('the cone game', () => {
  it('stands still until someone starts it', () => {
    expect(stepCones(NEW_RUN, 1, STANDARD_FEEL)).toBe(NEW_RUN)
    expect(START.phase).toBe('running')
  })

  it('jumps only from the road', () => {
    const up = stepCones(hop(START, STANDARD_FEEL), 0.1, STANDARD_FEEL)
    expect(up.height).toBeGreaterThan(0)
    expect(hop(up, STANDARD_FEEL)).toBe(up)
  })

  it('ends when you hit a cone, and starts over with zero', () => {
    let run: ConeRun = { ...START, score: 4, cones: [{ x: 90, passed: false }], nextCone: 9 }
    while (run.phase === 'running') run = stepCones(run, FRAME, STANDARD_FEEL)
    expect(run.score).toBe(4)
    expect(hop(run, STANDARD_FEEL)).toEqual(START)
  })

  it('counts every cone once', () => {
    let run: ConeRun = { ...START, height: 1000, cones: [{ x: 40, passed: false }], nextCone: 9 }
    for (let i = 0; i < 20; i++) run = stepCones(run, FRAME, STANDARD_FEEL)
    expect(run.score).toBe(1)
  })

  it('feels different on different bikes, and has a standard for a new one', () => {
    expect(new Set(Object.values(FEELS).map(({ speed, jump, half }) => `${speed} ${jump} ${half}`)).size).toBeGreaterThan(5)
    expect(feelOf('a-new-bike')).toBe(STANDARD_FEEL)
    expect(feelOf('constructor')).toBe(STANDARD_FEEL)
  })

  it.each([...Object.entries(FEELS), ['a new bike', STANDARD_FEEL] as const])('can be survived for 60 seconds on %s', (_, feel) => {
    for (let seed = 1; seed <= 25; seed++) {
      const run = robotRides(feel, 60, seeded(seed))
      expect(run.phase, `seed ${seed}, ${run.seconds} s`).toBe('running')
      expect(run.score).toBeGreaterThan(30)
    }
  })
})
