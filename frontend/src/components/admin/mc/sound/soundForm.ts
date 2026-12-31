import type { LoopTimes, SoundInput } from '../../../../api/sounds'
import type { AdminMotorcycle, SoundCategory, SoundClip, SoundPlacement } from '../../../../api/types'
import { MIN_LOOP_S } from './analyse'
import { type EngineTimes, suggestParts, timesOf } from './parts'

export type SoundForm = Omit<SoundInput, 'version'>
export type LoopMarker = 'start' | 'loopStart' | 'loopEnd'

export const CATEGORIES = ['ENGINE', 'MUSIC', 'EFFECT', 'AMBIENCE'] as const satisfies SoundCategory[]

/** Var ett ljud kan höras. Samma som SoundCategory i backend. Motorerna väljs på hojen. */
export const PLACEMENTS = {
  ENGINE: [], MUSIC: ['SPEAKERS'], EFFECT: ['LAMP', 'POOL'], AMBIENCE: ['BACKGROUND'],
} as const satisfies Record<SoundCategory, SoundPlacement[]>

/** Musik och miljö hörs direkt när de sparas. En effekt måste få en plats, och en motor en hoj. */
export const firstPlacement = (category: SoundCategory): SoundPlacement | null =>
  (category === 'MUSIC' ? 'SPEAKERS' : category === 'AMBIENCE' ? 'BACKGROUND' : null)

/** Kortaste ljudet som går att spara. */
export const minSeconds = (category: SoundCategory) => (category === 'EFFECT' ? 0.05 : MIN_LOOP_S)

/** Tiderna för ett nytt ljud. Bara en motor har delar. */
export const firstTimes = (category: SoundCategory, samples: Float32Array, rate: number): EngineTimes => (category === 'ENGINE'
  ? timesOf(suggestParts(samples, rate))
  : { start: 0, startEnd: null, loopStart: 0, loopEnd: samples.length / rate })

/** Så länge före skarven man börjar lyssna. */
const BEFORE_SEAM_S = 2
export const beforeSeam = ({ loopStart, loopEnd }: Pick<LoopTimes, 'loopStart' | 'loopEnd'>) => Math.max(loopStart, loopEnd - BEFORE_SEAM_S)

export const toForm = (r: SoundClip): SoundForm => ({
  name: r.name, category: r.category, placement: r.placement, start: r.start, startEnd: r.startEnd, loopStart: r.loopStart, loopEnd: r.loopEnd,
  volume: r.volume, rev: r.rev, leave: r.leave, credit: r.credit, sourceUrl: r.sourceUrl,
})

/** Ljudet så som det låter med det som står i formuläret. */
export const withForm = (r: SoundClip, f: SoundForm): SoundClip => ({ ...r, ...f })

export interface Marker<Key extends string = string> {
  key: Key
  value: number
  /** Mellan de här går den att dra, så att markörerna aldrig byter plats. */
  min: number
  max: number
}

/** Musik kan ha en början som inte upprepas. En motor har delar i stället, se parts.ts. */
const hasIntro = (category: SoundCategory) => category === 'MUSIC'

export const loopMarkers = ({ category, start, loopStart, loopEnd }: SoundForm, duration: number): Marker<LoopMarker>[] => (hasIntro(category) ? [
  { key: 'start', value: start, min: 0, max: loopStart },
  { key: 'loopStart', value: loopStart, min: start, max: loopEnd - MIN_LOOP_S },
  { key: 'loopEnd', value: loopEnd, min: loopStart + MIN_LOOP_S, max: duration },
] : [
  { key: 'loopStart', value: loopStart, min: 0, max: loopEnd - minSeconds(category) },
  { key: 'loopEnd', value: loopEnd, min: loopStart + minSeconds(category), max: duration },
])

/** Utan egen startmarkör börjar ljudet där slingan gör det. */
export const withMarker = ({ category }: SoundForm, key: LoopMarker, seconds: number): Partial<SoundForm> =>
  (key === 'loopStart' && !hasIntro(category) ? { start: seconds, loopStart: seconds } : { [key]: seconds })

/** En annan kategori kan inte ligga kvar på samma plats, och har inte samma delar. */
export const withCategory = (form: SoundForm, category: SoundCategory): Partial<SoundForm> => ({
  category, placement: firstPlacement(category), start: form.loopStart, startEnd: null, rev: null, leave: null,
})

/** Dit markören får flyttas, i hundradelar. */
export const placed = ({ min, max }: Marker, to: number) =>
  Math.min(max, Math.max(min, Math.round(to * 100) / 100))

/** "Harley Idle_02.mp3" blir "Harley Idle 02". */
export const nameOf = (file: File) => file.name.replace(/\.[^.]+$/, '').replace(/[_\s]+/g, ' ').trim().slice(0, 80) || 'Ljud'

export const usedBy = (bikes: AdminMotorcycle[], id: string) => bikes.filter((bike) => bike.engineRecording?.id === id)
