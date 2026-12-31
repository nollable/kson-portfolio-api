import type { SpotPlace } from '../measures'
import type { Pen } from '../pen'
import { placeOnPath } from '../ride/path'

/** Något som pågår. until är null så länge det gör det. Tiderna är rummets egna sekunder. */
export interface Period {
  since: number
  until: number | null
}

/** Ger perioden efter en bildruta där det pågick eller inte. */
export function updatePeriod(before: Period | null, going: boolean, time: number): Period | null {
  if (going) return before && before.until === null ? before : { since: time, until: null }
  return before && before.until === null ? { ...before, until: time } : before
}

const LIFE_S = 1.4

export interface Particle {
  number: number
  age: number
}

/** De som syns just nu när en ny släpps ut var gap:e sekund. De sista får leva klart. */
export function particlesAt(period: Period | null, gap: number, time: number): Particle[] {
  if (!period) return []
  const last = Math.floor(((period.until ?? time) - period.since) / gap)
  const particles: Particle[] = []
  for (let number = last; number > 0; number--) {
    const age = time - period.since - number * gap
    if (age >= LIFE_S) break
    particles.push({ number, age })
  }
  return particles
}

/** Ett tal mellan 0 och 1 som alltid är samma för samma nummer. */
const varied = (number: number): number => (number * 0.618) % 1
const strength = (age: number): number => (1 - age / LIFE_S) * 0.7

/** Avgaserna bakom hojen på vridplattan. */
export function drawExhaust(pen: Pen, period: Period | null, home: SpotPlace, time: number): void {
  const { x, y, facing } = placeOnPath(home, 1)
  for (const { number, age } of particlesAt(period, 0.06, time)) {
    const speed = 14 + varied(number) * 10
    pen.faded(strength(age), () => pen.rect(x + (facing === 1 ? 4 : 116) - facing * speed * age, y - 8 - 8 * age, 3, 3, '#c3cddb'))
  }
}

/** Noterna ur högtalarna. */
export function drawNotes(pen: Pen, period: Period | null, time: number, color: string): void {
  for (const { number, age } of particlesAt(period, 0.4, time)) {
    const x = (number % 2 ? 825 : 1015) + (varied(number) * 16 - 8) * age
    const y = 100 - 16 * age
    pen.faded(strength(age), () => {
      pen.rect(x, y, 2, 2, color)
      pen.rect(x + 2, y - 5, 1, 6, color)
    })
  }
}
