import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SoundClip } from '../../../../api/types'
import { fakeAudio } from '../../../../test/fakeAudio'
import { positionAfter, smoothLoop, withoutClipping, withSmoothSeam } from './clip'

const RECORDING: SoundClip = {
  id: '1', name: 'Harley', category: 'ENGINE', placement: null, audioUrl: '/a.mp3', start: 0.5, loopStart: 3, loopEnd: 9, volume: 0.8, rev: null, credit: '', sourceUrl: '', version: 0,
}
const settle = () => new Promise((done) => setTimeout(done, 5))

describe('the seam', () => {
  it('ends in the sound that comes right before the loop', () => {
    const samples = Float32Array.from({ length: 100 }, (_, i) => i)
    const smooth = withSmoothSeam(samples, 40, 90, 10)
    // Nästa prov är det första i slingan, 40.
    expect(smooth[89]).toBeCloseTo(39)
    expect([...smooth.slice(0, 80)]).toEqual([...samples.slice(0, 80)])
    expect([...smooth.slice(90)]).toEqual([...samples.slice(90)])
  })

  it('leaves the sound alone when there is nothing before the loop', () => {
    const samples = Float32Array.from({ length: 20 }, (_, i) => i)
    expect([...withSmoothSeam(samples, 0, 20, 10)]).toEqual([...samples])
  })
})

it('lowers a throttle that would crack, but never raises one', () => {
  expect(withoutClipping(Float32Array.from([0.5, -1]), 2)).toBe(0.5)
  expect(withoutClipping(Float32Array.from([0.1, -0.2]), 1)).toBe(1)
})

describe('a loop that begins with the file', () => {
  const samples = () => [new Float32Array(100).fill(1)]
  it('keeps its length for music, with soft edges', () => {
    const { channels: [smooth], loopStart, loopEnd } = smoothLoop(samples(), 0, 100, 10, true)
    expect([loopStart, loopEnd]).toEqual([0, 100])
    expect(smooth[99]).toBeCloseTo(0)
    expect(smooth[0]).toBeLessThan(0.2)
    expect(smooth[50]).toBe(1)
  })

  it('fades into its own beginning for everything else', () => {
    const ramp = [Float32Array.from({ length: 100 }, (_, i) => i)]
    const { channels: [smooth], loopStart } = smoothLoop(ramp, 0, 100, 10, false)
    expect(loopStart).toBe(10)
    // Nästa prov är 10, det första i den kortare slingan.
    expect(smooth[99]).toBeCloseTo(9)
  })
})

it('plays the start once, and then only the loop', () => {
  expect(positionAfter(2, 0.5, 3, 9)).toBe(2.5)
  expect(positionAfter(8.5, 0.5, 3, 9)).toBe(3)
  expect(positionAfter(20.5, 0.5, 3, 9)).toBe(3)
  expect(positionAfter(22, 0.5, 3, 9)).toBe(4.5)
})

describe('a recorded engine', () => {
  let audio: ReturnType<typeof fakeAudio>
  let fetched: string[]
  let missing: boolean
  let startClip: typeof import('./clip').startClip

  beforeEach(async () => {
    vi.resetModules()
    audio = fakeAudio()
    fetched = []
    missing = false
    vi.stubGlobal('fetch', async (url: string) => {
      fetched.push(url)
      return missing ? new Response(null, { status: 404 }) : new Response(new Uint8Array(4))
    })
    startClip = (await import('./clip')).startClip
  })
  afterEach(() => vi.unstubAllGlobals())

  it('loops between its times and starts where the recording starts', async () => {
    startClip(RECORDING)
    await settle()
    expect(audio.sources()).toMatchObject([{ loop: true, loopStart: 3, loopEnd: 9, startedAt: [0, 0.5] }])
  })

  it('is only fetched once', async () => {
    startClip(RECORDING).stop()
    startClip(RECORDING)
    await settle()
    expect(fetched).toEqual(['/a.mp3'])
  })

  it('stays silent when it is turned off before the file has come', async () => {
    startClip(RECORDING).stop()
    await settle()
    expect(audio.started()).toBe(0)
  })

  it('plays an effect once, only between its times', async () => {
    startClip({ ...RECORDING, category: 'EFFECT', loopStart: 0.5, loopEnd: 1.25 })
    await settle()
    expect(audio.sources()[0].loop).toBeFalsy()
    expect(audio.sources()[0].startedAt).toEqual([0, 0.5, 0.75])
  })

  it('stops when it is turned off', async () => {
    const engine = startClip(RECORDING)
    await settle()
    expect(audio.playing()).toBe(1)
    engine.stop()
    engine.stop()
    expect(audio.playing()).toBe(0)
    expect(engine.position()).toBeNull()
  })

  it('plays the throttle once at a time, from its own file', async () => {
    const engine = startClip({ ...RECORDING, rev: { audioUrl: '/rev.mp3', start: 1, end: 3 } })
    await settle()
    engine.rev()
    engine.rev()
    await settle()
    expect(audio.sources()).toHaveLength(2)
    expect(audio.sources()[1]).toMatchObject({ startedAt: [0, 1, 2] })
    engine.stop()
    expect(audio.playing()).toBe(0)
  })

  it('has no throttle without a sound for it', async () => {
    const engine = startClip(RECORDING)
    await settle()
    engine.rev()
    await settle()
    expect(audio.started()).toBe(1)
  })

  it('has the simple sound when the file is missing, and tries again the next time', async () => {
    missing = true
    const engine = startClip(RECORDING, { fallback: 'V_TWIN' })
    await settle()
    expect(audio.playing()).toBe(1)
    engine.stop()
    expect(audio.playing()).toBe(0)
    missing = false
    startClip(RECORDING, { fallback: 'V_TWIN' })
    await settle()
    expect(audio.sources().at(-1)).toMatchObject({ loopStart: 3 })
  })
})
