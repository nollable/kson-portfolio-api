import { vi } from 'vitest'

interface FakeSource {
  loop?: boolean
  loopStart?: number
  loopEnd?: number
  startedAt?: number[]
  /** Sätts av den som vill veta när ljudet är slut. */
  onended?: () => void
}

/** Webbläsarens ljud, som bara räknar det som startas och stoppas. Alla filer är 12 sekunder. */
export function fakeAudio() {
  let started = 0
  let stopped = 0
  const sources: FakeSource[] = []
  const param = () => ({
    value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, cancelScheduledValues: () => {},
  })
  const node = () => {
    const self = {
      connect: (next: unknown) => next, disconnect: () => {},
      gain: param(), frequency: param(), playbackRate: param(),
      startedAt: undefined as number[] | undefined,
      onended: undefined as (() => void) | undefined,
      start: (...at: number[]) => { started++; self.startedAt = at },
      stop: () => { stopped++ },
    }
    return self
  }
  const rate = 100
  const file = () => ({
    sampleRate: rate, length: 12 * rate, duration: 12, numberOfChannels: 1,
    getChannelData: () => new Float32Array(12 * rate).fill(0.5), copyToChannel: () => {},
  })
  vi.stubGlobal('AudioContext', class {
    readonly sampleRate = 8000
    readonly currentTime = 0
    readonly destination = {}
    resume = async () => {}
    createBuffer = file
    decodeAudioData = async () => file()
    createBufferSource = () => {
      const source = node()
      sources.push(source)
      return source
    }
    createBiquadFilter = node
    createGain = node
    createOscillator = node
  })
  return { started: () => started, playing: () => started - stopped, sources: () => sources }
}
