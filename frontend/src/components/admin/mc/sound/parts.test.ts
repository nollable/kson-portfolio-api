import { describe, expect, it } from 'vitest'
import type { SoundClip } from '../../../../api/types'
import { moved, outerRange, type Parts, partsOf, suggestPart, suggestParts, timesOf, withParts } from './parts'

const RATE = 1000
/** Styrka och längd, en del i taget. */
const sound = (...parts: [level: number, seconds: number][]) => Float32Array.from(
  parts.flatMap(([level, seconds]) => Array.from({ length: seconds * RATE }, (_, i) => (i % 2 ? level : -level))))

const clip: SoundClip = {
  id: '1', name: 'Harley', category: 'ENGINE', placement: null, audioUrl: '/a.mp3', start: 1, startEnd: null, loopStart: 4, loopEnd: 10,
  volume: 1, rev: null, leave: { audioUrl: '/own.mp3', start: 0, end: 3 }, credit: '', sourceUrl: '', version: 0,
}

describe('the suggestion for a file with everything in it', () => {
  // Tystnad, start, tomgång, gas och tystnad, som en inspelning från Freesound.
  const file = sound([0, 1], [0.6, 3], [0.2, 12], [0.8, 5], [0.02, 1])
  const parts = suggestParts(file, RATE)

  it('finds the start and the idle, and leaves the throttle to the owner', () => {
    expect(parts.START?.from).toBeCloseTo(0.97)
    expect(parts.START?.to).toBe(parts.IDLE.from)
    expect(parts.IDLE.from).toBeGreaterThanOrEqual(4)
    expect(parts.IDLE.to).toBe(16)
    expect([parts.REV, parts.LEAVE]).toEqual([null, null])
  })

  it('puts the throttle on the loud part when it is asked for, and rides away until the end', () => {
    expect(suggestPart('REV', parts, file, RATE)).toEqual({ from: 16, to: 21 })
    expect(suggestPart('LEAVE', parts, file, RATE)).toEqual({ from: 16, to: 22 })
  })
})

it('has no start for a file with only idle, but always a place for one that is asked for', () => {
  const file = sound([0.2, 5])
  const parts = suggestParts(file, RATE)
  expect(parts.START).toBeNull()
  const start = suggestPart('START', parts, file, RATE)
  expect(start.to - start.from).toBeGreaterThanOrEqual(0.2)
  const rev = suggestPart('REV', parts, file, RATE)
  expect(rev.to).toBe(5)
  expect(rev.to - rev.from).toBeGreaterThan(1)
})

describe('the parts of a saved engine', () => {
  it('have a start when it goes straight into the idle, as before there were parts', () => {
    expect(partsOf(clip)).toMatchObject({ START: { from: 1, to: 4 }, IDLE: { from: 4, to: 10 }, REV: null, LEAVE: { from: 0, to: 3 } })
    expect(partsOf({ ...clip, start: 4 }).START).toBeNull()
  })

  it('are saved the way they were read', () => {
    expect(timesOf(partsOf({ ...clip, start: 12, startEnd: 14 }))).toEqual({ start: 12, startEnd: 14, loopStart: 4, loopEnd: 10 })
    expect(timesOf(partsOf({ ...clip, start: 4 }))).toEqual({ start: 4, startEnd: null, loopStart: 4, loopEnd: 10 })
  })

  it('are in the file of the engine, unless they have one of their own', () => {
    const { rev, leave } = withParts(clip, { ...partsOf(clip), REV: { from: 11, to: 12 }, LEAVE: { from: 1, to: 2 } })
    expect(rev).toEqual({ audioUrl: '/a.mp3', start: 11, end: 12 })
    expect(leave).toEqual({ audioUrl: '/own.mp3', start: 1, end: 2 })
  })
})

it('cuts from the first part to the last, and moves the times with it', () => {
  const parts: Parts = { START: { from: 10, to: 12 }, IDLE: { from: 4, to: 8 }, REV: null, LEAVE: { from: 11, to: 16 } }
  expect(outerRange(parts)).toEqual({ from: 4, to: 16 })
  expect(moved(parts, 4, 0.5)).toEqual({ START: { from: 12, to: 16 }, IDLE: { from: 0, to: 8 }, REV: null, LEAVE: { from: 14, to: 24 } })
})
