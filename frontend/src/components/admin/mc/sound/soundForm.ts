import type { EngineRecordingInput } from '../../../../api/engineRecordings'
import type { AdminMotorcycle, EngineRecording } from '../../../../api/types'
import { MIN_LOOP_S, MIN_REV_S } from './analyse'

export type SoundForm = Omit<EngineRecordingInput, 'version'>
export type LoopMarker = 'start' | 'loopStart' | 'loopEnd'
export type RevMarker = 'revStart' | 'revEnd'

export const toForm = (r: EngineRecording): SoundForm => ({
  name: r.name, start: r.start, loopStart: r.loopStart, loopEnd: r.loopEnd, volume: r.volume,
  revStart: r.rev?.start ?? null, revEnd: r.rev?.end ?? null, credit: r.credit, sourceUrl: r.sourceUrl,
})

/** Ljudet så som det låter med det som står i formuläret. */
export const withForm = (r: EngineRecording, f: SoundForm): EngineRecording => ({
  ...r, start: f.start, loopStart: f.loopStart, loopEnd: f.loopEnd, volume: f.volume,
  rev: r.rev && { ...r.rev, start: f.revStart ?? r.rev.start, end: f.revEnd ?? r.rev.end },
})

export interface Marker<Key extends string = string> {
  key: Key
  value: number
  /** Mellan de här går den att dra, så att markörerna aldrig byter plats. */
  min: number
  max: number
}

export const loopMarkers = ({ start, loopStart, loopEnd }: SoundForm, duration: number): Marker<LoopMarker>[] => [
  { key: 'start', value: start, min: 0, max: loopStart },
  { key: 'loopStart', value: loopStart, min: start, max: loopEnd - MIN_LOOP_S },
  { key: 'loopEnd', value: loopEnd, min: loopStart + MIN_LOOP_S, max: duration },
]

export const revMarkers = ({ revStart, revEnd }: SoundForm, duration: number): Marker<RevMarker>[] => {
  const from = revStart ?? 0
  const to = revEnd ?? duration
  return [
    { key: 'revStart', value: from, min: 0, max: to - MIN_REV_S },
    { key: 'revEnd', value: to, min: from + MIN_REV_S, max: duration },
  ]
}

/** Dit markören får flyttas, i hundradelar. */
export const placed = ({ min, max }: Marker, to: number) =>
  Math.min(max, Math.max(min, Math.round(to * 100) / 100))

/** "Harley Idle_02.mp3" blir "Harley Idle 02". */
export const nameOf = (file: File) => file.name.replace(/\.[^.]+$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 80) || 'Ljud'

export const usedBy = (bikes: AdminMotorcycle[], id: string) => bikes.filter((bike) => bike.engineRecording?.id === id)
