import { describe, expect, it } from 'vitest'
import { draggedWheels, gripAt, NEW_WHEELS, parseWheels, toWheelFields } from './wheels'

const wheels = { rearX: 24, rearY: 47, frontX: 94, frontY: 48, radius: 14 }
const fields = toWheelFields(wheels)

describe('the fields', () => {
  it('gives back the wheels that were put in', () => {
    expect(parseWheels(fields)).toEqual(wheels)
    expect(parseWheels(toWheelFields(null))).toBeNull()
  })

  it('needs all five or none, in whole pixels', () => {
    expect(parseWheels({ ...fields, radius: '' })).toBeUndefined()
    expect(parseWheels({ ...fields, rearX: '24.5' })).toBeUndefined()
    expect(parseWheels({ ...fields, radius: '0' })).toBeUndefined()
  })

  it('must have the whole wheels inside the picture, up to the edge', () => {
    expect(parseWheels({ ...fields, rearX: '14', frontX: '106', frontY: '50' })).toBeDefined()
    expect(parseWheels({ ...fields, rearX: '13' })).toBeUndefined()
    expect(parseWheels({ ...fields, frontX: '107' })).toBeUndefined()
    expect(parseWheels({ ...fields, frontY: '51' })).toBeUndefined()
  })

  it('starts with wheels that can be saved', () => {
    expect(parseWheels(toWheelFields(NEW_WHEELS))).toEqual(NEW_WHEELS)
  })
})

describe('dragging', () => {
  it('takes hold of a wheel, its ring or nothing', () => {
    expect(gripAt(wheels, { x: 26, y: 45 })).toBe('rear')
    expect(gripAt(wheels, { x: 94, y: 48 })).toBe('front')
    expect(gripAt(wheels, { x: 108, y: 48 })).toBe('radius')
    expect(gripAt(wheels, { x: 60, y: 20 })).toBeNull()
  })

  it('moves one wheel and leaves the other', () => {
    expect(draggedWheels(wheels, 'rear', { x: 24, y: 47 }, { x: 27, y: 45 })).toEqual({ ...wheels, rearX: 27, rearY: 45 })
    expect(draggedWheels(wheels, 'front', { x: 94, y: 48 }, { x: 90, y: 49 })).toEqual({ ...wheels, frontX: 90, frontY: 49 })
  })

  it('changes the size of both with the ring', () => {
    expect(draggedWheels(wheels, 'radius', { x: 108, y: 48 }, { x: 106.5, y: 48.5 })).toEqual({ ...wheels, radius: 12 })
  })

  it.each(['rear', 'front', 'radius'] as const)('never leaves the picture with %s', (grip) => {
    for (const to of [{ x: -500, y: -500 }, { x: 500, y: 500 }]) {
      const after = draggedWheels(wheels, grip, { x: 24, y: 47 }, to)
      expect(parseWheels(toWheelFields(after))).toEqual(after)
    }
  })
})
