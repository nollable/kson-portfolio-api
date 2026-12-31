import { describe, expect, it } from 'vitest'
import { SPRITE } from '../garage/stage'
import { depthAt, depthUrl, mirrorWheels, solidColumns, THICK, thicken } from './thick'

const RED = [200, 0, 0, 255]
const WHEELS = { rearX: 22, rearY: 50, frontX: 90, frontY: 50, radius: 9 }

/** En röd ruta på en genomskinlig bild. */
function block(x: number, y: number, width: number, height: number) {
  const pixels = new Uint8ClampedArray(SPRITE.width * SPRITE.height * 4)
  for (let row = y; row < y + height; row++) {
    for (let column = x; column < x + width; column++) pixels.set(RED, (row * SPRITE.width + column) * 4)
  }
  return pixels
}
const at = (pixels: Uint8ClampedArray, x: number, y: number) => [...pixels.slice((y * THICK.width + x) * 4, (y * THICK.width + x) * 4 + 4)]

describe('thicken', () => {
  const thick = thicken(block(10, 20, 100, 20), null)

  it('keeps the picture itself unchanged, in front', () => {
    expect(at(thick, 10, 20 + THICK.top)).toEqual(RED)
    expect(at(thick, 109, 39 + THICK.top)).toEqual(RED)
  })

  it('adds a lighter top and a darker side up to the right', () => {
    expect(at(thick, 60, 20 + THICK.top - 1)).toEqual([236, 0, 0, 255])
    expect(at(thick, 110, 30 + THICK.top)).toEqual([160, 0, 0, 255])
  })

  it('leaves the rest see-through', () => {
    expect(at(thick, 5, 30 + THICK.top)[3]).toBe(0)
    expect(at(thick, 60, 20 + THICK.top - 6)[3]).toBe(0)
  })
})

describe('depthAt', () => {
  const pixels = block(0, 0, SPRITE.width, SPRITE.height)

  it('is nothing between the spokes, so that you see through the wheel', () => {
    expect(depthAt(pixels, WHEELS, false, 24, 50)).toBe(0)
    expect(depthAt(pixels, null, false, 24, 50)).toBe(5)
  })

  it('is smaller on the tyre than on the body, and smaller still on the handlebars', () => {
    expect(depthAt(pixels, WHEELS, false, 22 + 11, 50)).toBe(4)
    expect(depthAt(pixels, WHEELS, false, 56, 30)).toBe(5)
    expect(depthAt(pixels, WHEELS, false, 56, 10)).toBe(1)
  })

  it('is smaller on a slim moped', () => {
    expect(depthAt(pixels, WHEELS, true, 56, 30)).toBe(4)
  })
})

it('finds the columns with colour', () => {
  expect(solidColumns(block(24, 7, 72, 57))).toEqual({ from: 24, to: 95 })
})

it('moves the wheels to the other side when the bike is mirrored', () => {
  expect(mirrorWheels(WHEELS)).toEqual({ rearX: 97, rearY: 50, frontX: 29, frontY: 50, radius: 9 })
})

describe('a bike with a drawn depth', () => {
  const tube = block(60, 30, 2, 20)
  const drawn = (depth: number) => new Uint8Array(SPRITE.width * SPRITE.height).fill(depth)

  it('has the tube on both sides, with nothing in between', () => {
    const thick = thicken(tube, null, drawn(106))
    expect(at(thick, 60, 40 + THICK.top)).toEqual(RED)
    expect(at(thick, 63, 40 + THICK.top)[3]).toBe(0)
    expect(at(thick, 66, 40 + THICK.top - 6)).toEqual([132, 0, 0, 255])
  })

  it('is solid all the way in otherwise', () => {
    const thick = thicken(tube, null, drawn(6))
    for (let z = 1; z <= 6; z++) expect(at(thick, 61 + z, 40 + THICK.top - z)[3]).toBe(255)
  })

  it('comes with the site, but not with an uploaded picture', () => {
    expect(depthUrl('/sprites/mc/harley-chopper.png')).toBe('/sprites/mc/djup/harley-chopper.png')
    expect(depthUrl('/api/images/motorcycles/1.png')).toBeNull()
  })
})
