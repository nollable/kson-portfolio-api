import { afterEach, describe, expect, it, vi } from 'vitest'
import { engineCycle, startEngine } from './engine'
import { notesAt, startMusic } from './music'
import { particlesAt, updatePeriod } from './particles'

const RATE = 8000
const still = () => 0.5

afterEach(() => vi.unstubAllGlobals())

describe('the engine', () => {
  it('has its own rhythm for every kind', () => {
    const lengths = (['V_TWIN', 'FOUR', 'SINGLE'] as const).map((sound) => engineCycle(sound, RATE, still).length)
    expect(lengths).toEqual([1280, 800, 256])
  })

  it.each(['V_TWIN', 'FOUR', 'SINGLE'] as const)('is heard but not distorted for %s', (sound) => {
    const loudest = Math.max(...engineCycle(sound, RATE).map(Math.abs))
    expect(loudest).toBeGreaterThan(0.2)
    // Volymen sänks till 0,35 innan ljudet når högtalaren.
    expect(loudest * 0.35).toBeLessThan(1)
  })
})

describe('the music', () => {
  it('starts every bar with a chord, a bass and a drum', () => {
    expect(notesAt(0, () => 1).map(({ wave }) => wave)).toEqual(['triangle', 'triangle', 'triangle', 'triangle', 'sine', 'sine'])
  })

  it('changes chord every bar and repeats after four', () => {
    const lowest = [0, 1, 2, 3, 4].map((bar) => notesAt(bar * 16, () => 1)[0].frequency)
    expect(new Set(lowest).size).toBe(4)
    expect(lowest[4]).toBe(lowest[0])
  })
})

it('does nothing in a browser without sound', () => {
  vi.stubGlobal('AudioContext', undefined)
  expect(() => { startEngine('FOUR').stop(); startMusic()() }).not.toThrow()
})

describe('the smoke and the notes', () => {
  it('come while it is going, and fade away when it stops', () => {
    const going = updatePeriod(null, true, 1)
    expect(updatePeriod(going, true, 2)).toBe(going)
    expect(particlesAt(going, 0.5, 2.1).map(({ number }) => number)).toEqual([2, 1])
    const stopped = updatePeriod(going, false, 2.1)
    expect(particlesAt(stopped, 0.5, 2.8).map(({ number }) => number)).toEqual([2, 1])
    expect(particlesAt(stopped, 0.5, 9)).toEqual([])
  })

  it('do not come when the time stands still', () => {
    expect(particlesAt(updatePeriod(null, true, 0), 0.5, 0)).toEqual([])
  })
})
