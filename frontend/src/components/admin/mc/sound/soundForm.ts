import type { LoopTimes, SoundInput } from '../../../../api/sounds'
import type { AdminMotorcycle, SoundCategory, SoundClip, SoundPlacement } from '../../../../api/types'
import { MIN_LOOP_S, MIN_REV_S, suggestTimes } from './analyse'

export type SoundForm = Omit<SoundInput, 'version'>
export type LoopMarker = 'start' | 'loopStart' | 'loopEnd'
export type RevMarker = 'revStart' | 'revEnd'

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

/** Så mycket får förslaget missa i kanterna och ändå räknas som hela biten. */
const EDGE_S = 0.6

/**
 * Tiderna för ett nytt ljud. Bara en motor har en start som inte ska upprepas. Är den redan klippt till bara tomgång
 * loopas hela biten, så att skarven blir där man klippte.
 */
export function firstTimes(category: SoundCategory, samples: Float32Array, rate: number): LoopTimes {
  const whole = { start: 0, loopStart: 0, loopEnd: samples.length / rate }
  if (category !== 'ENGINE') return whole
  const times = suggestTimes(samples, rate)
  return times.loopStart <= EDGE_S && whole.loopEnd - times.loopEnd <= EDGE_S ? whole : times
}

/** Så länge före skarven man börjar lyssna. */
const BEFORE_SEAM_S = 2
export const beforeSeam = ({ loopStart, loopEnd }: LoopTimes) => Math.max(loopStart, loopEnd - BEFORE_SEAM_S)

export const toForm = (r: SoundClip): SoundForm => ({
  name: r.name, category: r.category, placement: r.placement, start: r.start, loopStart: r.loopStart, loopEnd: r.loopEnd,
  volume: r.volume, revStart: r.rev?.start ?? null, revEnd: r.rev?.end ?? null, credit: r.credit, sourceUrl: r.sourceUrl,
})

/** Ljudet så som det låter med det som står i formuläret. */
export const withForm = (r: SoundClip, f: SoundForm): SoundClip => ({
  ...r, category: f.category, start: f.start, loopStart: f.loopStart, loopEnd: f.loopEnd, volume: f.volume,
  rev: r.rev && { ...r.rev, start: f.revStart ?? r.rev.start, end: f.revEnd ?? r.rev.end },
})

export interface Marker<Key extends string = string> {
  key: Key
  value: number
  /** Mellan de här går den att dra, så att markörerna aldrig byter plats. */
  min: number
  max: number
}

/** Bara motorer och musik kan ha en början som inte upprepas. */
const hasIntro = (category: SoundCategory) => category === 'ENGINE' || category === 'MUSIC'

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

/** En annan kategori kan inte ligga kvar på samma plats, och har kanske ingen egen start. */
export const withCategory = (form: SoundForm, category: SoundCategory): Partial<SoundForm> => ({
  category, placement: firstPlacement(category), start: hasIntro(category) ? form.start : form.loopStart,
})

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
