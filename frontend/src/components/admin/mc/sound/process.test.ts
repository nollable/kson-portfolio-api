import { describe, expect, it } from 'vitest'
import { atSpeed, cut, evened, mono, NO_TOOLS, toWav, wavBytes } from './process'

const RATE = 100
const ramp = (length: number) => Float32Array.from({ length }, (_, i) => i / length)

describe('a part of a file', () => {
  it('has only what is between the times, and leaves the file alone', () => {
    const file = ramp(300)
    const [part] = cut([file], RATE, 1, 2, { ...NO_TOOLS, fadeIn: 0.5 })
    expect(part).toHaveLength(100)
    expect(part[0]).toBe(0)
    expect(part[99]).toBe(file[199])
    expect(file[100]).toBe(ramp(300)[100])
  })

  it('fades out to silence', () => {
    const [part] = cut([new Float32Array(200).fill(1)], RATE, 0, 2, { ...NO_TOOLS, fadeOut: 1 })
    expect([part[50], part[150], part[199]]).toEqual([1, expect.closeTo(0.49), 0])
  })

  it('is longer at a lower speed', () => {
    expect(atSpeed(ramp(100), 0.5)).toHaveLength(200)
    expect(atSpeed(Float32Array.from([0, 1]), 0.5)[1]).toBe(0.5)
    expect(cut([ramp(300)], RATE, 0, 3, { ...NO_TOOLS, speed: 1.5 })[0]).toHaveLength(200)
  })

  it('has the quiet and the loud closer to each other when it is evened out', () => {
    const samples = Float32Array.from({ length: 800 }, (_, i) => (i < 400 ? 0.1 : 0.8) * (i % 2 ? 1 : -1))
    const [even] = evened([samples], RATE)
    expect(Math.abs(even[100])).toBeGreaterThan(0.25)
    expect(Math.abs(even[700])).toBeLessThan(0.8)
    expect(Math.max(...even)).toBeLessThanOrEqual(1)
  })

  it('survives silence', () => {
    expect([...evened([new Float32Array(100)], RATE)[0]].every((sample) => sample === 0)).toBe(true)
  })
})

it('mixes the channels into one', () => {
  expect([...mono([Float32Array.from([1, 0]), Float32Array.from([0, 0])])[0]]).toEqual([0.5, 0])
})

it('writes a WAV file with 16 bits and the channels in turn', async () => {
  const wav = toWav([Float32Array.from([0, 2]), Float32Array.from([-1, 0.5])], 48000)
  const view = new DataView(await wav.arrayBuffer())
  expect(wav.size).toBe(wavBytes(2 / 48000, 48000, 2))
  expect([view.getUint16(22, true), view.getUint32(24, true), view.getUint32(40, true)]).toEqual([2, 48000, 8])
  expect([44, 46, 48, 50].map((at) => view.getInt16(at, true))).toEqual([0, -32767, 32767, 16384])
})
