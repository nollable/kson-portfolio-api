import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { EngineRecording } from '../../../../api/types'
import { fakeAudio } from '../../../../test/fakeAudio'
import { positionAfter, withoutClipping, withSmoothSeam } from './recording'

const RECORDING: EngineRecording = {
  id: '1', name: 'Harley', audioUrl: '/a.mp3', start: 0.5, loopStart: 3, loopEnd: 9, volume: 0.8, rev: null, credit: '', sourceUrl: '', version: 0,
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
  let startRecording: typeof import('./recording').startRecording

  beforeEach(async () => {
    vi.resetModules()
    audio = fakeAudio()
    fetched = []
    missing = false
    vi.stubGlobal('fetch', async (url: string) => {
      fetched.push(url)
      return missing ? new Response(null, { status: 404 }) : new Response(new Uint8Array(4))
    })
    startRecording = (await import('./recording')).startRecording
  })
  afterEach(() => vi.unstubAllGlobals())

  it('loops between its times and starts where the recording starts', async () => {
    startRecording(RECORDING)
    await settle()
    expect(audio.sources()).toMatchObject([{ loop: true, loopStart: 3, loopEnd: 9, startedAt: [0, 0.5] }])
  })

  it('is only fetched once', async () => {
    startRecording(RECORDING).stop()
    startRecording(RECORDING)
    await settle()
    expect(fetched).toEqual(['/a.mp3'])
  })

  it('stays silent when it is turned off before the file has come', async () => {
    startRecording(RECORDING).stop()
    await settle()
    expect(audio.started()).toBe(0)
  })

  it('stops when it is turned off', async () => {
    const engine = startRecording(RECORDING)
    await settle()
    expect(audio.playing()).toBe(1)
    engine.stop()
    engine.stop()
    expect(audio.playing()).toBe(0)
    expect(engine.position()).toBeNull()
  })

  it('plays the throttle once at a time, from its own file', async () => {
    const engine = startRecording({ ...RECORDING, rev: { audioUrl: '/rev.mp3', start: 1, end: 3 } })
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
    const engine = startRecording(RECORDING)
    await settle()
    engine.rev()
    await settle()
    expect(audio.started()).toBe(1)
  })

  it('has the simple sound when the file is missing, and tries again the next time', async () => {
    missing = true
    const engine = startRecording(RECORDING, { fallback: 'V_TWIN' })
    await settle()
    expect(audio.playing()).toBe(1)
    engine.stop()
    expect(audio.playing()).toBe(0)
    missing = false
    startRecording(RECORDING, { fallback: 'V_TWIN' })
    await settle()
    expect(audio.sources().at(-1)).toMatchObject({ loopStart: 3 })
  })
})
