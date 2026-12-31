import { describe, expect, it } from 'vitest'
import { scrollLeftFor } from './camera'
import { ROOM, ZONES } from './measures'

describe('scrollLeftFor', () => {
  it('puts the point in the middle of the view', () => {
    expect(scrollLeftFor(570, ROOM.width * 2, 400)).toBe((570 - ROOM.left) * 2 - 200)
  })

  it('never goes outside the room', () => {
    expect(scrollLeftFor(ROOM.left, 2940, 400)).toBe(0)
    expect(scrollLeftFor(ROOM.right, 2940, 400)).toBe(2940 - 400)
  })

  it('shows the sold ones, the garage and the man cave on a computer', () => {
    expect(scrollLeftFor(ZONES.sold, ROOM.width, 720)).toBe(0)
    expect(scrollLeftFor(ZONES.workshop, ROOM.width, 720)).toBe(-ROOM.left)
    expect(scrollLeftFor(ZONES.mancave, ROOM.width, 720)).toBe(ROOM.width - 720)
  })

  it('gives every button its own view on a phone', () => {
    // 390 px brett och 520 px högt.
    const views = Object.values(ZONES).map((x) => scrollLeftFor(x, 520 * (ROOM.width / ROOM.height), 390))
    expect(new Set(views).size).toBe(5)
  })
})
