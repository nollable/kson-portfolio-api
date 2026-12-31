import type { EngineSound, SoundCategory, SoundClip, SoundPart } from '../../../../api/types'
import { openAudio } from './audio'
import { type RunningEngine, SILENT, startEngine } from './engine'
import { loadSound } from './loadSound'

/** Så lång är övergången där ljudet börjar om. Musik måste behålla takten, så där är den bara ett hundradels sekund. */
const SEAM_S = { ENGINE: 0.12, AMBIENCE: 0.5, MUSIC: 0.01, EFFECT: 0 } as const satisfies Record<SoundCategory, number>
const FADE_S = 0.25
/** Så snabbt byter tomgången och gaspådraget plats. */
const CROSS_S = 0.08
/** Den som åker iväg tonar bort så här länge på slutet. */
const LEAVE_FADE_S = 1.2
/** Ligger starten så här nära tomgången går den rakt in i den, utan övergång. */
const JOINED_S = 0.02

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

export interface Loop {
  channels: Float32Array<ArrayBuffer>[]
  loopStart: number
  loopEnd: number
}

/**
 * Som withSmoothSeam, även när det inte finns något före slingan att tona från, som i ett ljud som är klippt på pricken.
 * Musik får då bara kanterna mjukade, så att takten håller. Annat tonas över i sin egen början, och slingan blir så mycket kortare.
 */
export function smoothLoop(channels: Float32Array[], loopStart: number, loopEnd: number, longest: number, keepLength: boolean): Loop {
  const length = Math.min(longest, Math.floor((loopEnd - loopStart) / 2))
  if (loopStart >= length) return { channels: channels.map((samples) => withSmoothSeam(samples, loopStart, loopEnd, length)), loopStart, loopEnd }
  return {
    channels: channels.map((samples) => {
      const smooth = new Float32Array(samples)
      for (let i = 0; i < length; i++) {
        const phase = ((i + 1) / length) * (Math.PI / 2)
        const end = loopEnd - length + i
        smooth[end] = samples[end] * Math.cos(phase)
        if (keepLength) smooth[loopStart + i] = samples[loopStart + i] * Math.sin(phase)
        else smooth[end] += samples[loopStart + i] * Math.sin(phase)
      }
      return smooth
    }),
    loopStart: keepLength ? loopStart : loopStart + length,
    loopEnd,
  }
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

/** Om starten ligger för sig, och inte slutar där tomgången börjar. */
const hasOwnStart = ({ startEnd, loopStart }: SoundClip): boolean => startEnd !== null && Math.abs(startEnd - loopStart) > JOINED_S

/** Hur länge starten hörs innan motorn går på tomgång. */
export const startSeconds = (clip: SoundClip): number => (hasOwnStart(clip) ? clip.startEnd ?? 0 : clip.loopStart) - clip.start

export interface RunningClip extends RunningEngine {
  setVolume: (volume: number) => void
  /** Sekunder in i filen, eller null innan den låter. */
  position: () => number | null
}

interface Options {
  /** Sekunder in i filen. Annars från clip.start. */
  from?: number
  /** Redan avkodad, annars hämtas clip.audioUrl. */
  file?: AudioBuffer
  /** Spelas en gång i stället för i en slinga. En effekt gör alltid det. */
  once?: boolean
  /** En motors enkla ljud, om filen inte går att hämta. */
  fallback?: EngineSound
  onStart?: () => void
  /** När ett ljud som spelas en gång är slut, eller hojen har åkt iväg. */
  onEnd?: () => void
  /** Filen gick inte att hämta. */
  onError?: () => void
}

/** Spelar ett ljud: från början en gång, och sedan slingan tills det stängs av. */
export function startClip(clip: SoundClip, options: Options = {}): RunningClip {
  const { from = clip.start, file: decoded, once = clip.category === 'EFFECT', fallback = 'NONE', onStart, onEnd, onError } = options
  const audio = openAudio()
  if (!audio) return { ...SILENT, setVolume: () => {}, position: () => null }
  const output = audio.createGain()
  output.gain.value = clip.volume
  output.connect(audio.destination)
  const idle = audio.createGain()
  idle.connect(output)
  const sources = new Set<AudioBufferSourceNode>()
  let stopped = false
  let instead: RunningEngine | null = null
  let position = (): number | null => null
  let revvingUntil = 0
  let left = false
  /** Gaspådraget eller den som åker iväg, medan det låter. */
  let part: { file: SoundPart; began: number; length: number; volume: GainNode } | null = null
  const fileOf = (audioUrl: string) => (decoded && audioUrl === clip.audioUrl ? Promise.resolve(decoded) : loadSound(audioUrl))

  const play = (file: AudioBuffer) => {
    if (stopped) return
    const rate = file.sampleRate
    const end = Math.min(Math.floor(clip.loopEnd * rate), file.length)
    const source = audio.createBufferSource()
    const began = audio.currentTime
    source.connect(idle)
    sources.add(source)
    if (once) {
      source.buffer = file
      source.onended = () => {
        sources.delete(source)
        position = () => null
        if (!stopped) onEnd?.()
      }
      source.start(began, from, Math.max(0, end / rate - from))
      position = () => Math.min(end / rate, from + audio.currentTime - began)
    } else {
      const channels = Array.from({ length: file.numberOfChannels }, (_, channel) => file.getChannelData(channel))
      const begin = Math.min(Math.floor(clip.loopStart * rate), end - 1)
      const loop = smoothLoop(channels, begin, end, Math.floor(SEAM_S[clip.category] * rate), clip.category === 'MUSIC')
      const smooth = audio.createBuffer(file.numberOfChannels, file.length, rate)
      loop.channels.forEach((samples, channel) => smooth.copyToChannel(samples, channel))
      source.buffer = smooth
      source.loop = true
      source.loopStart = loop.loopStart / rate
      source.loopEnd = loop.loopEnd / rate
      if (clip.startEnd !== null && hasOwnStart(clip) && from === clip.start) {
        // Starten ligger för sig, så den spelas ur originalet och tonas över i tomgången.
        const length = Math.min(clip.startEnd, file.duration) - from
        const cross = Math.min(CROSS_S, length / 2)
        const starter = audio.createBufferSource()
        starter.buffer = file
        const fadeOut = audio.createGain()
        starter.connect(fadeOut).connect(idle)
        fadeOut.gain.setValueAtTime(1, began + length - cross)
        fadeOut.gain.linearRampToValueAtTime(0, began + length)
        sources.add(starter)
        starter.onended = () => sources.delete(starter)
        starter.start(began, from, length)
        source.disconnect()
        const fadeIn = audio.createGain()
        source.connect(fadeIn).connect(idle)
        fadeIn.gain.setValueAtTime(0, began + length - cross)
        fadeIn.gain.linearRampToValueAtTime(1, began + length)
        source.start(began + length - cross, source.loopStart)
        position = () => {
          const passed = audio.currentTime - began
          return passed < length ? from + passed : positionAfter(passed - length + cross, source.loopStart, source.loopStart, source.loopEnd)
        }
      } else {
        source.start(began, from)
        position = () => positionAfter(audio.currentTime - began, from, source.loopStart, source.loopEnd)
      }
    }
    onStart?.()
  }
  void fileOf(clip.audioUrl).then(play).catch(() => {
    if (stopped) return
    if (onError) onError()
    else instead = startEngine(fallback)
  })
  // Hämtas redan nu, så att gasen svarar direkt.
  for (const later of [clip.rev, clip.leave]) if (later) fileOf(later.audioUrl).catch(() => {})

  /** Spelar en del i stället för tomgången, och ger sekunderna den låter. 0 om den är för kort. */
  const playPart = (what: SoundPart, file: AudioBuffer, back: boolean): number => {
    const now = audio.currentTime
    const length = Math.min(what.end, file.duration) - what.start
    if (length <= 2 * CROSS_S) return 0
    const source = audio.createBufferSource()
    source.buffer = file
    const volume = audio.createGain()
    const level = withoutClipping(file.getChannelData(0), clip.volume)
    source.connect(volume).connect(output)
    const fade = back ? CROSS_S : Math.min(LEAVE_FADE_S, length / 2)
    volume.gain.setValueAtTime(0, now)
    volume.gain.linearRampToValueAtTime(level, now + CROSS_S)
    volume.gain.setValueAtTime(level, now + length - fade)
    volume.gain.linearRampToValueAtTime(0, now + length)
    idle.gain.cancelScheduledValues(now)
    idle.gain.setValueAtTime(idle.gain.value, now)
    idle.gain.linearRampToValueAtTime(0, now + CROSS_S)
    if (back) {
      idle.gain.setValueAtTime(0, now + length - CROSS_S)
      idle.gain.linearRampToValueAtTime(1, now + length)
    }
    if (part && now < part.began + part.length) {
      part.volume.gain.cancelScheduledValues(now)
      part.volume.gain.setValueAtTime(part.volume.gain.value, now)
      part.volume.gain.linearRampToValueAtTime(0, now + CROSS_S)
    }
    part = { file: what, began: now, length, volume }
    sources.add(source)
    source.onended = () => {
      sources.delete(source)
      if (back || stopped) return
      stop()
      onEnd?.()
    }
    source.start(now, what.start, length)
    return length
  }

  const rev = () => {
    if (instead) instead.rev()
    const { rev: what } = clip
    if (!what || left || position() === null || audio.currentTime < revvingUntil) return
    void fileOf(what.audioUrl).then((file) => {
      if (stopped || left || audio.currentTime < revvingUntil) return
      revvingUntil = audio.currentTime + playPart(what, file, true)
    }).catch(() => {})
  }

  const leave = () => {
    if (stopped || left) return
    const { leave: what } = clip
    if (!what || position() === null) {
      stop()
      onEnd?.()
      return
    }
    left = true
    void fileOf(what.audioUrl).then((file) => {
      if (stopped) return
      if (playPart(what, file, false) > 0) return
      stop()
      onEnd?.()
    }).catch(() => stop())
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
  return {
    stop, rev, leave,
    setVolume: (volume) => { output.gain.value = volume },
    position: () => {
      const passed = part ? audio.currentTime - part.began : 0
      if (!part || stopped || passed >= part.length) return position()
      // Ligger delen i en annan fil finns den inte i bilden.
      return part.file.audioUrl === clip.audioUrl ? part.file.start + passed : null
    },
  }
}
