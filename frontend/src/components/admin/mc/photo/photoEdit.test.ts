import { describe, expect, it } from 'vitest'
import { centeredCrop, changeCrop, type Crop, MIN_SIDE, NO_EDIT, toneTable, turnedSize, turnRight, WHOLE } from './photoEdit'

const crop: Crop = { x: 0.25, y: 0.25, w: 0.5, h: 0.5 }

describe('turning', () => {
  it('swaps the sides every other quarter', () => {
    const size = { width: 800, height: 600 }
    expect([0, 1, 2, 3].map((turns) => turnedSize(size, turns).width)).toEqual([800, 600, 800, 600])
  })

  it('keeps the same part of the picture cropped', () => {
    // Övre vänstra hörnet hamnar uppe till höger.
    const turned = turnRight({ ...NO_EDIT, crop: { x: 0, y: 0, w: 0.5, h: 0.25 } })
    expect(turned).toMatchObject({ turns: 1, crop: { x: 0.75, y: 0, w: 0.25, h: 0.5 } })
  })

  it('is back where it began after four quarters', () => {
    const start = { ...NO_EDIT, crop: { x: 0.125, y: 0.25, w: 0.5, h: 0.25 } }
    expect(turnRight(turnRight(turnRight(turnRight(start))))).toEqual(start)
  })
})

describe('cropping', () => {
  it('moves, but never outside the picture', () => {
    expect(changeCrop(crop, 'move', 0.125, -0.125, null)).toEqual({ x: 0.375, y: 0.125, w: 0.5, h: 0.5 })
    expect(changeCrop(crop, 'move', 5, -5, null)).toEqual({ x: 0.5, y: 0, w: 0.5, h: 0.5 })
  })

  it('changes from a corner while the opposite one stays', () => {
    expect(changeCrop(crop, 'nw', -0.125, 0.125, null)).toEqual({ x: 0.125, y: 0.375, w: 0.625, h: 0.375 })
    expect(changeCrop(crop, 'se', 9, 9, null)).toEqual({ x: 0.25, y: 0.25, w: 0.75, h: 0.75 })
  })

  it('never becomes too small to grab', () => {
    const { w, h } = changeCrop(crop, 'se', -9, -9, null)
    expect([w, h]).toEqual([MIN_SIDE, MIN_SIDE])
  })

  it.each(['nw', 'ne', 'sw', 'se'] as const)('keeps the shape and stays inside from %s', (corner) => {
    for (const [dx, dy] of [[9, 9], [-9, -9], [0.1, -0.2], [-0.2, 0.1]]) {
      const { x, y, w, h } = changeCrop(crop, corner, dx, dy, 2)
      expect(w / h).toBeCloseTo(2)
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(-1e-9)
      expect(Math.max(x + w, y + h)).toBeLessThanOrEqual(1 + 1e-9)
    }
  })

  it('starts with the largest one of a shape', () => {
    expect(centeredCrop(1)).toEqual(WHOLE)
    expect(centeredCrop(0.5)).toEqual({ x: 0.25, y: 0, w: 0.5, h: 1 })
    expect(centeredCrop(2)).toEqual({ x: 0, y: 0.25, w: 1, h: 0.5 })
  })
})

describe('light', () => {
  it('changes nothing at 100 percent', () => {
    expect([...toneTable(NO_EDIT)]).toEqual(Array.from({ length: 256 }, (_, i) => i))
  })

  it('makes it brighter, or further from the middle with more contrast', () => {
    expect(toneTable({ brightness: 150, contrast: 100 })[100]).toBe(150)
    const table = toneTable({ brightness: 100, contrast: 150 })
    expect(table[60]).toBeLessThan(60)
    expect(table[200]).toBeGreaterThan(200)
    expect([table[0], table[255]]).toEqual([0, 255])
  })
})
