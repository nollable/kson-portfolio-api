import { expect, it } from 'vitest'
import { ROOM, TURNTABLE } from '../measures'
import { ZOOM, zoomTransform } from './zoom'

const shift = (transform: string) => Number(/translate\(([-\d.]+)%/.exec(transform)?.[1]) / 100
/** Var i bild vridplattan hamnar, som andel av det man ser. */
const stageAt = (scrolled: number, view: number, phone: boolean) =>
  (shift(zoomTransform(scrolled, view, phone)) + ((TURNTABLE.x - ROOM.left) / ROOM.width) * ZOOM - scrolled) / view

it('puts the turntable beside the panel on a computer, however far the room is scrolled', () => {
  const view = 720 / ROOM.width
  expect(stageAt(-ROOM.left / ROOM.width, view, false)).toBeCloseTo(0.27)
  expect(stageAt(1 - view, view, false)).toBeCloseTo(0.27)
})

it('puts the turntable in the middle on a phone', () => {
  expect(stageAt(0.35, 0.22, true)).toBeCloseTo(0.5)
})
