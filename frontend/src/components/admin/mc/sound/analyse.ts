import type { LoopTimes } from '../../../../api/sounds'
import type { SoundCategory } from '../../../../api/types'

/** Kortare än så går inte att spara, se SoundClip i backend. */
export const MIN_LOOP_S = 0.5
export const MIN_REV_S = 0.2
export const MAX_VOLUME = 2

const WINDOW_S = 0.25
/** Så mycket starkare eller svagare än det vanliga får tomgången vara. */
const STEADY = 1.6
/** Så starkt ska ljuden vara ungefär, så att hojarna låter lika mycket och miljön håller sig i bakgrunden. */
const TARGET_LEVEL = { ENGINE: 0.12, MUSIC: 0.09, EFFECT: 0.2, AMBIENCE: 0.03 } as const satisfies Record<SoundCategory, number>

/** En kort knäpp är nästan bara topp, så där är det toppen som avgör hur stark den låter. */
const HIGHEST = { ENGINE: 1, MUSIC: 1, EFFECT: 0.4, AMBIENCE: 1 } as const satisfies Record<SoundCategory, number>

/** Tiderna när starten går rakt in i slingan. */
type Times = Omit<LoopTimes, 'startEnd'>

const round = (seconds: number) => Math.floor(seconds * 100) / 100

/** Medelstyrkan mellan två ljudprover. */
function level(samples: Float32Array, from: number, to: number): number {
  let sum = 0
  for (let i = from; i < to; i++) sum += samples[i] ** 2
  return Math.sqrt(sum / Math.max(1, to - from))
}

/** Den starkaste punkten i varje del av ljudet, till vågformen. */
export function peaks(samples: Float32Array, count: number): number[] {
  return Array.from({ length: count }, (_, i) => {
    const end = Math.floor(((i + 1) * samples.length) / count)
    let highest = 0
    for (let j = Math.floor((i * samples.length) / count); j < end; j++) highest = Math.max(highest, Math.abs(samples[j]))
    return highest
  })
}

/** Första gången det låter, så att tystnaden före hoppas över. */
export function firstSound(samples: Float32Array, rate: number): number {
  const loudest = peaks(samples, 1)[0]
  const at = samples.findIndex((sample) => Math.abs(sample) > loudest * 0.03)
  return Math.max(0, round(at / rate - 0.03))
}

/** Ett förslag på tiderna: slingan blir det längsta stycket där motorn låter ungefär lika starkt hela tiden. */
export function suggestTimes(samples: Float32Array, rate: number): Times {
  const duration = samples.length / rate
  const size = Math.floor(rate * WINDOW_S)
  const levels = Array.from({ length: Math.floor(samples.length / size) }, (_, i) => level(samples, i * size, (i + 1) * size))
  const usual = [...levels].sort((a, b) => a - b)[Math.floor(levels.length / 2)] ?? 0
  let best = { from: 0, to: 0 }
  let from = 0
  levels.forEach((value, i) => {
    if (value < usual / STEADY || value > usual * STEADY) from = i + 1
    else if (i + 1 - from > best.to - best.from) best = { from, to: i + 1 }
  })
  const start = firstSound(samples, rate)
  // Det första fönstret kan vara halvt in i starten.
  const loopStart = Math.max(start, (best.from + 1) * WINDOW_S)
  const loopEnd = round(best.to * WINDOW_S)
  if (loopEnd - loopStart >= 1) return { start, loopStart, loopEnd }
  const third = round(Math.max(start, duration / 3))
  return round(duration) - third >= MIN_LOOP_S
    ? { start, loopStart: third, loopEnd: round(duration) }
    : { start: 0, loopStart: 0, loopEnd: round(duration) }
}

/** Volymen som gör slingan ungefär lika stark som i de andra ljuden av samma slag, utan att det starkaste i filen spricker. */
export function suggestVolume(samples: Float32Array, rate: number, { loopStart, loopEnd }: Pick<Times, 'loopStart' | 'loopEnd'>, category: SoundCategory = 'ENGINE'): number {
  const usual = level(samples, Math.floor(loopStart * rate), Math.min(samples.length, Math.floor(loopEnd * rate)))
  const loudest = peaks(samples, 1)[0]
  if (!usual || !loudest) return 1
  return Math.max(0.02, Math.round(Math.min(TARGET_LEVEL[category] / usual, HIGHEST[category] / loudest, MAX_VOLUME) * 100) / 100)
}
