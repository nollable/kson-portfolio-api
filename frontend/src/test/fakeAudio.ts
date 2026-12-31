import { vi } from 'vitest'

/** Webbläsarens ljud, som bara räknar det som startas och stoppas. */
export function fakeAudio() {
  let started = 0
  let stopped = 0
  const param = () => ({
    value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, cancelScheduledValues: () => {},
  })
  const node = () => {
    const self = {
      connect: (next: unknown) => next, disconnect: () => {},
      gain: param(), frequency: param(), playbackRate: param(),
      start: () => { started++ }, stop: () => { stopped++ },
    }
    return self
  }
  vi.stubGlobal('AudioContext', class {
    readonly sampleRate = 8000
    readonly currentTime = 0
    readonly destination = {}
    resume = async () => {}
    createBuffer = () => ({ copyToChannel: () => {} })
    createBufferSource = node
    createBiquadFilter = node
    createGain = node
    createOscillator = node
  })
  return { started: () => started, playing: () => started - stopped }
}
