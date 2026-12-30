import type { Lamp } from '../../../../api/types'
import { SPRITE } from '../../../mc/garage/stage'

export const LAMP_SIDES = ['x', 'y', 'w', 'h'] as const

/** Strålkastaren som text, som i sifferfälten. Alla tomma betyder ingen strålkastare. */
export type LampFields = Record<(typeof LAMP_SIDES)[number], string>

/** En punkt i pixelbildens egna pixlar. Får ha decimaler och ligga utanför bilden. */
export interface Point {
  x: number
  y: number
}

/** Så nära strålkastaren man får ta för att flytta den. Den är bara några pixlar stor. */
const GRAB = 3

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const toFields = (lamp: Lamp | null): LampFields => ({
  x: String(lamp?.x ?? ''), y: String(lamp?.y ?? ''), w: String(lamp?.w ?? ''), h: String(lamp?.h ?? ''),
})

/** null när alla fält är tomma, och undefined när det inte blir en ruta inom bilden. Samma regler som Lamp i backend. */
export function parseLamp(fields: LampFields): Lamp | null | undefined {
  if (LAMP_SIDES.every((side) => fields[side].trim() === '')) return null
  if (!LAMP_SIDES.every((side) => /^\d+$/.test(fields[side].trim()))) return undefined
  const lamp = { x: Number(fields.x), y: Number(fields.y), w: Number(fields.w), h: Number(fields.h) }
  const inside = lamp.w > 0 && lamp.h > 0 && lamp.x + lamp.w <= SPRITE.width && lamp.y + lamp.h <= SPRITE.height
  return inside ? lamp : undefined
}

/** Rutan mellan två punkter, med båda pixlarna inräknade. */
export function boxBetween(a: Point, b: Point): Lamp {
  const pixel = ({ x, y }: Point) =>
    ({ x: clamp(Math.floor(x), 0, SPRITE.width - 1), y: clamp(Math.floor(y), 0, SPRITE.height - 1) })
  const [from, to] = [pixel(a), pixel(b)]
  return {
    x: Math.min(from.x, to.x), y: Math.min(from.y, to.y),
    w: Math.abs(from.x - to.x) + 1, h: Math.abs(from.y - to.y) + 1,
  }
}

/** Samma ruta flyttad lika långt som från a till b, men aldrig utanför bilden. */
export const moved = (lamp: Lamp, a: Point, b: Point): Lamp => ({
  ...lamp,
  x: clamp(lamp.x + Math.round(b.x - a.x), 0, SPRITE.width - lamp.w),
  y: clamp(lamp.y + Math.round(b.y - a.y), 0, SPRITE.height - lamp.h),
})

export const isNear = ({ x, y, w, h }: Lamp, point: Point): boolean =>
  point.x >= x - GRAB && point.x <= x + w + GRAB && point.y >= y - GRAB && point.y <= y + h + GRAB
