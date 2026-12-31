import type { SoundClip, SoundPart } from '../../../../api/types'
import { MIN_LOOP_S, MIN_REV_S, suggestTimes } from './analyse'
import type { SoundForm } from './soundForm'

/** Delarna av en motor, i den ordning man hör dem. Bara tomgången måste finnas. */
export const PARTS = ['START', 'IDLE', 'REV', 'LEAVE'] as const
export type PartName = (typeof PARTS)[number]

/** Sekunder in i filen. */
export interface Range { from: number; to: number }
export type Parts = Record<PartName, Range | null> & { IDLE: Range }

/** Tiderna så som de sparas. */
export type EngineTimes = Pick<SoundForm, 'start' | 'startEnd' | 'loopStart' | 'loopEnd'>

export const minLength = (part: PartName) => (part === 'IDLE' ? MIN_LOOP_S : MIN_REV_S)

/** Var varje del ligger. En del med en egen fil har tiderna i den. */
export function partsOf({ start, startEnd, loopStart, loopEnd, rev, leave }: EngineTimes & Pick<SoundForm, 'rev' | 'leave'>): Parts {
  const range = (part: SoundPart | null) => part && { from: part.start, to: part.end }
  return {
    // Utan eget slut går starten rakt in i tomgången.
    START: startEnd !== null ? { from: start, to: startEnd } : loopStart - start >= MIN_REV_S ? { from: start, to: loopStart } : null,
    IDLE: { from: loopStart, to: loopEnd },
    REV: range(rev),
    LEAVE: range(leave),
  }
}

export const timesOf = ({ START, IDLE }: Parts): EngineTimes => ({
  start: START ? START.from : IDLE.from, startEnd: START ? START.to : null, loopStart: IDLE.from, loopEnd: IDLE.to,
})

const WINDOW_S = 0.25
/** Gasen är så mycket starkare än tomgången. */
const LOUD = 1.35

/** Det längsta stycket efter tomgången som är klart starkare än den, alltså gasen. null om det inte finns något. */
function loudAfter(samples: Float32Array, rate: number, idle: Range): Range | null {
  const level = (from: number, to: number) => {
    let sum = 0
    const end = Math.min(samples.length, Math.floor(to * rate))
    const begin = Math.floor(from * rate)
    for (let i = begin; i < end; i++) sum += samples[i] ** 2
    return Math.sqrt(sum / Math.max(1, end - begin))
  }
  const limit = level(idle.from, idle.to) * LOUD
  let best: Range | null = null
  let from: number | null = null
  for (let at = idle.to; at + WINDOW_S <= samples.length / rate; at += WINDOW_S) {
    if (level(at, at + WINDOW_S) < limit) {
      from = null
      continue
    }
    from ??= at
    if (!best || at + WINDOW_S - from > best.to - best.from) best = { from, to: at + WINDOW_S }
  }
  return best && best.to - best.from >= 0.5 ? best : null
}

/** Så mycket får förslaget missa i kanterna och ändå räknas som hela filen. */
const EDGE_S = 0.6

/**
 * Ett förslag när filen öppnas: starten och tomgången. Är den redan klippt till bara tomgång loopas allt, så att skarven
 * blir där man klippte. Gasen väljer man själv, för den kan vara både varva och åk iväg.
 */
export function suggestParts(samples: Float32Array, rate: number): Parts {
  const { start, loopStart, loopEnd } = suggestTimes(samples, rate)
  const duration = samples.length / rate
  if (loopStart <= EDGE_S && duration - loopEnd <= EDGE_S) return { START: null, IDLE: { from: 0, to: duration }, REV: null, LEAVE: null }
  return { START: loopStart - start >= 0.75 ? { from: start, to: loopStart } : null, IDLE: { from: loopStart, to: loopEnd }, REV: null, LEAVE: null }
}

/** Var en del hamnar när man klickar i den. */
export function suggestPart(part: PartName, parts: Parts, samples: Float32Array, rate: number): Range {
  const duration = samples.length / rate
  if (part === 'START') {
    const { start } = suggestTimes(samples, rate)
    const to = parts.IDLE.from - start >= MIN_REV_S ? parts.IDLE.from : Math.min(duration, start + 2)
    return { from: Math.max(0, Math.min(start, to - MIN_REV_S)), to }
  }
  const loud = loudAfter(samples, rate, parts.IDLE)
  // Den som åker iväg hörs tills det tar slut.
  if (loud) return part === 'LEAVE' ? { from: loud.from, to: duration } : loud
  const left = duration - parts.IDLE.to
  return left >= 1 ? { from: parts.IDLE.to, to: duration } : { from: Math.max(0, duration - Math.min(3, duration / 3)), to: duration }
}

/** Från den första delen till den sista. Det är det som sparas ur filen. */
export function outerRange(parts: Parts): Range {
  const used = PARTS.flatMap((part) => parts[part] ?? [])
  return { from: Math.min(...used.map(({ from }) => from)), to: Math.max(...used.map(({ to }) => to)) }
}

/** Tiderna i den bit som klipps ut, med en annan hastighet. */
export function moved(parts: Parts, start: number, speed: number): Parts {
  const move = (range: Range | null) => range && { from: Math.max(0, range.from - start) / speed, to: (range.to - start) / speed }
  return { START: move(parts.START), IDLE: move(parts.IDLE) as Range, REV: move(parts.REV), LEAVE: move(parts.LEAVE) }
}

/** Ljudet med delarna där de är. En del med egen fil behåller den. */
export function withParts(clip: SoundClip, parts: Parts): SoundClip {
  const part = (range: Range | null, before: SoundPart | null): SoundPart | null =>
    range && { audioUrl: before?.audioUrl ?? clip.audioUrl, start: range.from, end: range.to }
  return { ...clip, ...timesOf(parts), rev: part(parts.REV, clip.rev), leave: part(parts.LEAVE, clip.leave) }
}
