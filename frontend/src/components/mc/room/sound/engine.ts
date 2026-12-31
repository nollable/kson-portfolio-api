import type { EngineSound } from '../../../../api/types'
import { openAudio } from './audio'

interface Engine {
  /** Sekunder för ett varv i slingan. */
  cycle: number
  /** När på varvet cylindrarna tänder, 0 till 1. En V-twin tänder ojämnt. */
  firings: number[]
  /** Smällens ton, och hur snabbt den dör ut. */
  pitch: number
  decay: number
  /** Allt ljusare än så dämpas av ljuddämparen. */
  muffler: number
}

const ENGINES: Record<Exclude<EngineSound, 'NONE'>, Engine> = {
  V_TWIN: { cycle: 0.16, firings: [0, 0.4375], pitch: 62, decay: 38, muffler: 700 },
  FOUR: { cycle: 0.1, firings: [0, 0.25, 0.5, 0.75], pitch: 105, decay: 60, muffler: 1300 },
  SINGLE: { cycle: 0.032, firings: [0], pitch: 170, decay: 60, muffler: 2200 },
}

/** Ett varv på tomgång, som ljudprover. Slutet passar ihop med början. */
export function engineCycle(sound: Exclude<EngineSound, 'NONE'>, sampleRate: number, random: () => number = Math.random): Float32Array<ArrayBuffer> {
  const { cycle, firings, pitch, decay } = ENGINES[sound]
  const samples = new Float32Array(Math.floor(sampleRate * cycle))
  for (let i = 0; i < samples.length; i++) {
    firings.forEach((firing, cylinder) => {
      const since = ((i / samples.length - firing + 1) % 1) * cycle
      const bang = Math.sin(since * 2 * Math.PI * pitch) * 0.8 + (random() - 0.5) * 0.7
      samples[i] += bang * Math.exp(-since * decay) * (cylinder % 2 ? 0.8 : 1)
    })
  }
  return samples
}

const VOLUME = 0.35
const FADE_S = 0.25

export interface RunningEngine {
  stop: () => void
  /** Ett gaspådrag till. */
  rev: () => void
  /** Åker iväg och tystnar. Utan ett sådant ljud stängs motorn bara av. */
  leave: () => void
}

export const SILENT: RunningEngine = { stop: () => {}, rev: () => {}, leave: () => {} }

/** Startar motorn med ett gaspådrag. */
export function startEngine(sound: EngineSound): RunningEngine {
  const audio = sound === 'NONE' ? null : openAudio()
  if (!audio || sound === 'NONE') return SILENT
  const samples = engineCycle(sound, audio.sampleRate)
  const buffer = audio.createBuffer(1, samples.length, audio.sampleRate)
  buffer.copyToChannel(samples, 0)
  const source = audio.createBufferSource()
  source.buffer = buffer
  source.loop = true
  const muffler = audio.createBiquadFilter()
  muffler.type = 'lowpass'
  muffler.frequency.value = ENGINES[sound].muffler
  const volume = audio.createGain()
  source.connect(muffler).connect(volume).connect(audio.destination)

  const now = audio.currentTime
  volume.gain.setValueAtTime(0, now)
  volume.gain.linearRampToValueAtTime(VOLUME, now + 0.15)
  const rev = () => {
    const start = audio.currentTime
    source.playbackRate.cancelScheduledValues(start)
    source.playbackRate.setValueAtTime(1, start)
    source.playbackRate.linearRampToValueAtTime(2.6, start + 0.35)
    source.playbackRate.linearRampToValueAtTime(1, start + 1.3)
  }
  rev()
  source.start()

  const stop = () => {
    const end = audio.currentTime
    volume.gain.cancelScheduledValues(end)
    volume.gain.setValueAtTime(volume.gain.value, end)
    volume.gain.linearRampToValueAtTime(0, end + FADE_S)
    source.stop(end + FADE_S)
  }
  return { stop, rev, leave: stop }
}
