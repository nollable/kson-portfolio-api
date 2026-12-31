import type { EngineRecording, EngineSound } from '../../../../api/types'
import { openAudio } from './audio'
import { type RunningEngine, SILENT, startEngine } from './engine'
import { loadSound } from './loadSound'

/** Så lång är övergången där tomgången börjar om. */
const SEAM_S = 0.12
const FADE_S = 0.25
/** Så snabbt byter tomgången och gaspådraget plats. */
const CROSS_S = 0.08

/**
 * Ljudet med en mjuk skarv: slutet av slingan tonas över i det som kommer precis före början av den. Hoppet tillbaka
 * landar då mitt i samma ljud, så att det inte klickar.
 */
export function withSmoothSeam(samples: Float32Array, loopStart: number, loopEnd: number, longest: number): Float32Array<ArrayBuffer> {
  const smooth = new Float32Array(samples)
  const length = Math.min(longest, loopStart, Math.floor((loopEnd - loopStart) / 2))
  for (let i = 0; i < length; i++) {
    const phase = ((i + 1) / length) * (Math.PI / 2)
    smooth[loopEnd - length + i] = samples[loopEnd - length + i] * Math.cos(phase) + samples[loopStart - length + i] * Math.sin(phase)
  }
  return smooth
}

/** Så starkt gaspådraget får vara utan att det spricker. Tomgångens volym kan vara för hög för det. */
export function withoutClipping(samples: Float32Array, volume: number): number {
  const loudest = samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0)
  return Math.min(1, 1 / Math.max(1e-3, loudest * volume))
}

/** Var i filen man är efter så här många sekunder, när man började vid from. */
export function positionAfter(seconds: number, from: number, loopStart: number, loopEnd: number): number {
  const position = from + seconds
  return position < loopEnd ? position : loopStart + ((position - loopStart) % (loopEnd - loopStart))
}

export interface RunningRecording extends RunningEngine {
  setVolume: (volume: number) => void
  /** Sekunder in i filen, eller null innan den låter. */
  position: () => number | null
}

interface Options {
  /** Sekunder in i filen. Annars från recording.start. */
  from?: number
  /** Det enkla ljudet, om filen inte går att hämta. */
  fallback?: EngineSound
}

/** Startar en inspelad motor: starten hörs en gång, och sedan går den på tomgång tills den stängs av. */
export function startRecording(recording: EngineRecording, { from = recording.start, fallback = 'NONE' }: Options = {}): RunningRecording {
  const audio = openAudio()
  if (!audio) return { ...SILENT, setVolume: () => {}, position: () => null }
  const output = audio.createGain()
  output.gain.value = recording.volume
  output.connect(audio.destination)
  const idle = audio.createGain()
  idle.connect(output)
  const sources = new Set<AudioBufferSourceNode>()
  let stopped = false
  let instead: RunningEngine | null = null
  let position = (): number | null => null
  let revvingUntil = 0

  const play = (file: AudioBuffer) => {
    if (stopped) return
    const rate = file.sampleRate
    const loopEnd = Math.min(Math.floor(recording.loopEnd * rate), file.length)
    const loopStart = Math.min(Math.floor(recording.loopStart * rate), loopEnd - 1)
    const smooth = audio.createBuffer(file.numberOfChannels, file.length, rate)
    for (let channel = 0; channel < file.numberOfChannels; channel++) {
      smooth.copyToChannel(withSmoothSeam(file.getChannelData(channel), loopStart, loopEnd, Math.floor(SEAM_S * rate)), channel)
    }
    const source = audio.createBufferSource()
    source.buffer = smooth
    source.loop = true
    source.loopStart = loopStart / rate
    source.loopEnd = loopEnd / rate
    source.connect(idle)
    sources.add(source)
    const began = audio.currentTime
    source.start(began, from)
    position = () => positionAfter(audio.currentTime - began, from, source.loopStart, source.loopEnd)
  }
  loadSound(recording.audioUrl).then(play).catch(() => {
    if (!stopped) instead = startEngine(fallback)
  })
  // Hämtas redan nu, så att gasen svarar direkt.
  if (recording.rev) loadSound(recording.rev.audioUrl).catch(() => {})

  const rev = () => {
    if (instead) instead.rev()
    if (!recording.rev || position() === null || audio.currentTime < revvingUntil) return
    const { audioUrl, start, end } = recording.rev
    void loadSound(audioUrl).then((file) => {
      if (stopped || audio.currentTime < revvingUntil) return
      const now = audio.currentTime
      const length = Math.min(end, file.duration) - start
      if (length <= 2 * CROSS_S) return
      revvingUntil = now + length
      const source = audio.createBufferSource()
      source.buffer = file
      const volume = audio.createGain()
      const level = withoutClipping(file.getChannelData(0), recording.volume)
      source.connect(volume).connect(output)
      volume.gain.setValueAtTime(0, now)
      volume.gain.linearRampToValueAtTime(level, now + CROSS_S)
      volume.gain.setValueAtTime(level, now + length - CROSS_S)
      volume.gain.linearRampToValueAtTime(0, now + length)
      idle.gain.cancelScheduledValues(now)
      idle.gain.setValueAtTime(1, now)
      idle.gain.linearRampToValueAtTime(0, now + CROSS_S)
      idle.gain.setValueAtTime(0, now + length - CROSS_S)
      idle.gain.linearRampToValueAtTime(1, now + length)
      sources.add(source)
      source.onended = () => sources.delete(source)
      source.start(now, start, length)
    }).catch(() => {})
  }

  const stop = () => {
    if (stopped) return
    stopped = true
    instead?.stop()
    const now = audio.currentTime
    output.gain.cancelScheduledValues(now)
    output.gain.setValueAtTime(output.gain.value, now)
    output.gain.linearRampToValueAtTime(0, now + FADE_S)
    sources.forEach((source) => source.stop(now + FADE_S))
    position = () => null
  }
  return { stop, rev, setVolume: (volume) => { output.gain.value = volume }, position: () => position() }
}
