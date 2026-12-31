import { describe, expect, it } from 'vitest'
import { peaks, suggestTimes, suggestVolume } from './analyse'
import { firstTimes, loopMarkers, nameOf, placed, revMarkers, toForm } from './soundForm'

const RATE = 1000

/** Styrka och längd, en del i taget. */
const sound = (...parts: [level: number, seconds: number][]) => Float32Array.from(
  parts.flatMap(([level, seconds]) => Array.from({ length: seconds * RATE }, (_, i) => (i % 2 ? level : -level))))

describe('the suggested times', () => {
  it('skip the silence, and loop the idle between the starter and the throttle', () => {
    const { start, loopStart, loopEnd } = suggestTimes(sound([0, 1], [0.6, 2], [0.2, 10], [0.9, 2]), RATE)
    expect(start).toBeCloseTo(0.97)
    expect(loopStart).toBeGreaterThanOrEqual(3)
    expect(loopStart).toBeLessThan(4)
    expect(loopEnd).toBe(13)
  })

  it.each([0.6, 1.2, 4])('always give a loop that can be saved (%s s)', (seconds) => {
    const { start, loopStart, loopEnd } = suggestTimes(sound([0.5, seconds]), RATE)
    expect(start).toBeLessThanOrEqual(loopStart)
    expect(loopEnd - loopStart).toBeGreaterThanOrEqual(0.5)
    expect(loopEnd).toBeLessThanOrEqual(seconds)
  })

  it('work for a silent file', () => {
    expect(suggestTimes(sound([0, 3]), RATE).loopEnd).toBe(3)
  })
})

describe('the times of an engine', () => {
  it('are the whole part when it is only idle, so that the seam is where it was cut', () => {
    expect(firstTimes('ENGINE', sound([0.2, 5]), RATE)).toEqual({ start: 0, loopStart: 0, loopEnd: 5 })
  })

  it('leave the starter out of the loop', () => {
    expect(firstTimes('ENGINE', sound([0.6, 2], [0.2, 8]), RATE).loopStart).toBeGreaterThanOrEqual(2)
  })
})

describe('the suggested volume', () => {
  const times = { start: 0, loopStart: 0, loopEnd: 2 }
  it('raises a quiet idle and lowers a loud one', () => {
    expect(suggestVolume(sound([0.08, 2]), RATE, times)).toBe(1.5)
    expect(suggestVolume(sound([0.48, 2]), RATE, times)).toBe(0.25)
  })

  it('keeps a short click from being much louder than the rest', () => {
    expect(suggestVolume(sound([1, 0.01], [0, 1.99]), RATE, times, 'EFFECT')).toBe(0.4)
  })

  it('does not make the loudest part crack', () => {
    expect(suggestVolume(sound([0.08, 2], [1, 1]), RATE, times)).toBe(1)
  })
})

it('has the loudest sample of every part in the picture', () => {
  expect(peaks(Float32Array.from([0.5, -1, 0.25, 0]), 2)).toEqual([1, 0.25])
})

describe('the markers', () => {
  const form = toForm({
    id: '1', name: 'H', category: 'ENGINE', placement: null, audioUrl: '/a.mp3', start: 1, loopStart: 3, loopEnd: 9, volume: 1, version: 0, credit: '', sourceUrl: '',
    rev: { audioUrl: '/r.mp3', start: 0, end: 2 },
  })
  it('never pass each other or the end of the file', () => {
    const [start, loopStart, loopEnd] = loopMarkers(form, 12)
    expect(placed(start, 5)).toBe(3)
    expect(placed(start, -1)).toBe(0)
    expect(placed(loopStart, 20)).toBe(8.5)
    expect(placed(loopEnd, 20)).toBe(12)
    expect(placed(loopEnd, 4.126)).toBe(4.13)
    expect(placed(revMarkers(form, 5)[0], 4)).toBe(1.8)
  })
})

it('makes the name of the file name', () => {
  expect(nameOf(new File([], 'Harley_Idle  02.mp3'))).toBe('Harley Idle 02')
  expect(nameOf(new File([], '.mp3'))).toBe('Ljud')
})
