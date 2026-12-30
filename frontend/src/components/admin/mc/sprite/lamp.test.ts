import { describe, expect, it } from 'vitest'
import { boxBetween, isNear, moved, parseLamp, toFields } from './lamp'
import { pngSize } from './pngSize'

const lamp = { x: 77, y: 17, w: 3, h: 4 }

describe('the fields', () => {
  it('gives back the lamp that was put in', () => {
    expect(parseLamp(toFields(lamp))).toEqual(lamp)
    expect(parseLamp(toFields(null))).toBeNull()
  })

  it('needs all four or none', () => {
    expect(parseLamp({ ...toFields(lamp), h: '' })).toBeUndefined()
  })

  it('refuses decimals, negative numbers and a box without size', () => {
    expect(parseLamp({ ...toFields(lamp), x: '1.5' })).toBeUndefined()
    expect(parseLamp({ ...toFields(lamp), x: '-1' })).toBeUndefined()
    expect(parseLamp({ ...toFields(lamp), w: '0' })).toBeUndefined()
  })

  it('must be inside 120x64, up to the last pixel', () => {
    expect(parseLamp({ x: '117', y: '60', w: '3', h: '4' })).toEqual({ x: 117, y: 60, w: 3, h: 4 })
    expect(parseLamp({ x: '118', y: '60', w: '3', h: '4' })).toBeUndefined()
    expect(parseLamp({ x: '117', y: '61', w: '3', h: '4' })).toBeUndefined()
  })
})

describe('drawing a box', () => {
  it('is the same whichever corner it starts in, with both pixels counted', () => {
    const box = { x: 10, y: 20, w: 4, h: 3 }
    expect(boxBetween({ x: 10.2, y: 20.9 }, { x: 13.7, y: 22.1 })).toEqual(box)
    expect(boxBetween({ x: 13.7, y: 22.1 }, { x: 10.2, y: 20.9 })).toEqual(box)
  })

  it('stops at the edge of the sprite', () => {
    expect(boxBetween({ x: 118, y: 62 }, { x: 300, y: 300 })).toEqual({ x: 118, y: 62, w: 2, h: 2 })
    expect(boxBetween({ x: 1, y: 1 }, { x: -50, y: -9 })).toEqual({ x: 0, y: 0, w: 2, h: 2 })
  })
})

describe('moving the box', () => {
  it('keeps its size and stops at the edge', () => {
    expect(moved(lamp, { x: 78, y: 18 }, { x: 80.4, y: 17 })).toEqual({ x: 79, y: 16, w: 3, h: 4 })
    expect(moved(lamp, { x: 78, y: 18 }, { x: 500, y: 500 })).toEqual({ x: 117, y: 60, w: 3, h: 4 })
    expect(moved(lamp, { x: 78, y: 18 }, { x: -500, y: -500 })).toEqual({ x: 0, y: 0, w: 3, h: 4 })
  })

  it('can be grabbed a little outside, since it is so small', () => {
    expect(isNear(lamp, { x: 75, y: 23 })).toBe(true)
    expect(isNear(lamp, { x: 70, y: 18 })).toBe(false)
  })
})

describe('pngSize', () => {
  it('reads the size of a PNG', async () => {
    const png = new Uint8Array(33)
    png.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    new DataView(png.buffer).setUint32(16, 120)
    new DataView(png.buffer).setUint32(20, 64)
    expect(await pngSize(new Blob([png]))).toEqual({ width: 120, height: 64 })
  })

  it('gives null for another format and for a file that is too short', async () => {
    expect(await pngSize(new Blob(['x'.repeat(40)]))).toBeNull()
    expect(await pngSize(new Blob(['x']))).toBeNull()
  })
})
