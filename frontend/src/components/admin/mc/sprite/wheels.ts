import type { Wheels } from '../../../../api/types'
import { SPRITE } from '../../../mc/garage/stage'
import type { Point } from './lamp'

export const WHEEL_FIELDS = ['rearX', 'rearY', 'frontX', 'frontY', 'radius'] as const

/** Hjulen som text, som i sifferfälten. Alla tomma betyder inga hjul. */
export type WheelFields = Record<(typeof WHEEL_FIELDS)[number], string>

/** Där hjulen hamnar när man sätter dit dem. Ungefär rätt på de flesta hojar. */
export const NEW_WHEELS: Wheels = { rearX: 22, rearY: 50, frontX: 90, frontY: 50, radius: 9 }

const MIN_RADIUS = 4
/** Så nära ringen man får ta för att ändra storleken. */
const GRAB = 3

export type Grip = 'rear' | 'front' | 'radius'

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max)

export const toWheelFields = (wheels: Wheels | null): WheelFields =>
  Object.fromEntries(WHEEL_FIELDS.map((field) => [field, String(wheels?.[field] ?? '')])) as WheelFields

/** Största radien där båda hjulen ryms i bilden. */
const roomFor = ({ rearX, rearY, frontX, frontY }: Wheels): number =>
  Math.min(rearX, frontX, rearY, frontY, SPRITE.width - Math.max(rearX, frontX), SPRITE.height - Math.max(rearY, frontY))

/** null när alla fält är tomma, och undefined när hjulen inte ryms i bilden. Samma regler som Wheels i backend. */
export function parseWheels(fields: WheelFields): Wheels | null | undefined {
  if (WHEEL_FIELDS.every((field) => fields[field].trim() === '')) return null
  if (!WHEEL_FIELDS.every((field) => /^\d+$/.test(fields[field].trim()))) return undefined
  const wheels = Object.fromEntries(WHEEL_FIELDS.map((field) => [field, Number(fields[field])])) as Record<keyof WheelFields, number>
  return wheels.radius > 0 && wheels.radius <= roomFor(wheels) ? wheels : undefined
}

const hubs = ({ rearX, rearY, frontX, frontY }: Wheels) =>
  ({ rear: { x: rearX, y: rearY }, front: { x: frontX, y: frontY } })

/** Vad man tar tag i: ringen runt ett av hjulen, eller hjulet innanför. null när man tar bredvid. */
export function gripAt(wheels: Wheels, point: Point): Grip | null {
  const { rear, front } = hubs(wheels)
  const from = ({ x, y }: Point) => Math.hypot(point.x - x - 0.5, point.y - y - 0.5)
  const nearest = from(rear) <= from(front) ? 'rear' : 'front'
  const distance = Math.min(from(rear), from(front))
  if (Math.abs(distance - wheels.radius) <= GRAB) return 'radius'
  return distance < wheels.radius ? nearest : null
}

/** Hjulen när man har dragit från a till b. De hamnar aldrig utanför bilden. */
export function draggedWheels(wheels: Wheels, grip: Grip, a: Point, b: Point): Wheels {
  const { radius } = wheels
  if (grip === 'radius') {
    const { rear, front } = hubs(wheels)
    const hub = Math.hypot(a.x - rear.x, a.y - rear.y) <= Math.hypot(a.x - front.x, a.y - front.y) ? rear : front
    const reach = Math.round(Math.hypot(b.x - hub.x - 0.5, b.y - hub.y - 0.5))
    const room = roomFor(wheels)
    return { ...wheels, radius: clamp(reach, Math.min(MIN_RADIUS, room), room) }
  }
  const { x, y } = hubs(wheels)[grip]
  const nextX = clamp(x + Math.round(b.x - a.x), radius, SPRITE.width - radius)
  const nextY = clamp(y + Math.round(b.y - a.y), radius, SPRITE.height - radius)
  return grip === 'rear' ? { ...wheels, rearX: nextX, rearY: nextY } : { ...wheels, frontX: nextX, frontY: nextY }
}
