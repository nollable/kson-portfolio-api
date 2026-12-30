import { describe, expect, it } from 'vitest'
import roomCss from '../Room.css?raw'
import { advanceRide, AT_HOME, isRolling, type Ride, RIDE_SECONDS, type RidePhase } from './ride'

const OUT: Ride = { phase: 'out', progress: 1 }
const LEAVING: Ride = { phase: 'leaving', progress: 0.5 }
const RETURNING: Ride = { phase: 'returning', progress: 0.5 }
const STEP = 0.1 * RIDE_SECONDS

describe('advanceRide', () => {
  it.each<[RidePhase, boolean, Ride, number, RidePhase, number]>([
    ['home', false, AT_HOME, STEP, 'home', 0],
    ['home', true, AT_HOME, STEP, 'leaving', 0.1],
    ['leaving', true, LEAVING, STEP, 'leaving', 0.6],
    ['leaving', true, LEAVING, RIDE_SECONDS, 'out', 1],
    ['leaving', false, LEAVING, STEP, 'returning', 0.4],
    ['leaving', false, LEAVING, RIDE_SECONDS, 'home', 0],
    ['out', true, OUT, STEP, 'out', 1],
    ['out', false, OUT, STEP, 'returning', 0.9],
    ['returning', false, RETURNING, STEP, 'returning', 0.4],
    ['returning', false, RETURNING, RIDE_SECONDS, 'home', 0],
    ['returning', true, RETURNING, STEP, 'leaving', 0.6],
    ['returning', true, RETURNING, RIDE_SECONDS, 'out', 1],
  ])('from %s when chosen is %s', (_, chosen, before, seconds, phase, progress) => {
    const after = advanceRide(before, chosen, seconds, false)
    expect(after.phase).toBe(phase)
    expect(after.progress).toBeCloseTo(progress)
  })

  it('turns around where it is, without a jump, for quick clicks', () => {
    let ride = AT_HOME
    let last = 0
    for (let i = 0; i < 60; i++) {
      ride = advanceRide(ride, i % 7 < 4, 1 / 60, false)
      expect(Math.abs(ride.progress - last)).toBeLessThan(0.02)
      last = ride.progress
    }
  })

  it('does not wait in either direction with prefers-reduced-motion', () => {
    expect(advanceRide(AT_HOME, true, 0, true)).toEqual(OUT)
    expect(advanceRide(OUT, false, 0, true)).toEqual(AT_HOME)
  })

  it('is rolling only on the way', () => {
    expect([AT_HOME, LEAVING, OUT, RETURNING].map(isRolling)).toEqual([false, true, false, true])
  })
})

it('moves the camera in the same time', () => {
  expect(roomCss).toContain(`transition: transform ${RIDE_SECONDS * 1000}ms`)
})
