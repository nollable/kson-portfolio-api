import type { Pen } from '../pen'

const PIECES = 90
const SECONDS = 4
/** Den regnar över garaget. Mancaven till höger syns inte härifrån. */
const WIDTH = 716

export const isRaining = (since: number | null, now: number): boolean => since !== null && now - since < SECONDS * 1000

/** Ett tal mellan 0 och 1 som alltid är samma för samma bit. */
const varied = (piece: number, step: number): number => (piece * step) % 1

export function drawConfetti(pen: Pen, since: number | null, now: number, accent: string): void {
  if (since === null || !isRaining(since, now)) return
  const colors = ['#ffd84a', '#ffffff', accent]
  for (let i = 0; i < PIECES; i++) {
    const age = (now - since) / 1000 - varied(i, 0.618) * 1.2
    if (age < 0) continue
    const x = varied(i, 0.7549) * WIDTH + Math.sin(age * 4 + i) * 8
    const y = age * (150 + varied(i, 0.5698) * 90) - 4
    pen.rect(x, y, 3, Math.floor(age * 8 + i) % 2 ? 3 : 1, colors[i % colors.length])
  }
}
