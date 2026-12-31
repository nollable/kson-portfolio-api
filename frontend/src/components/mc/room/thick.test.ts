import { describe, expect, it } from 'vitest'
import { SPRITE } from '../garage/stage'
import { CENTER, depthAt, depthUrl, mirrorLamp, mirrorWheels, solidColumns, THICK, thicken } from './thick'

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
/** x och y som i den platta bilden, z steg snett uppåt höger. */
const at = (pixels: Uint8ClampedArray, x: number, y: number, z = 0) => {
  const i = ((y + THICK.top - z) * THICK.width + x + THICK.left + z) * 4
  return [...pixels.slice(i, i + 4)]
}

describe('thicken', () => {
  const thick = thicken(block(10, 20, 100, 20), null)

  it('keeps the picture itself unchanged, in front', () => {
    expect(at(thick, 10, 20)).toEqual(RED)
    expect(at(thick, 109, 39)).toEqual(RED)
  })

  it('adds a lighter top and a darker side up to the right', () => {
    const [top] = at(thick, 60, 19)
    const [side] = at(thick, 110, 30)
    expect(top).toBeGreaterThan(200)
    expect(side).toBeLessThan(200)
    expect(side).toBeGreaterThan(0)
  })

  it('leaves the rest see-through', () => {
    expect(at(thick, 5, 30)[3]).toBe(0)
    expect(at(thick, 60, 14)[3]).toBe(0)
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
  const size = SPRITE.width * SPRITE.height
  const tube = block(60, 30, 2, 20)
  /** Samma djup överallt, i tiondels steg från mitten. */
  const drawn = (outer: number, inner = 0) => ({ outer: new Uint8Array(size).fill(outer), inner: new Uint8Array(size).fill(inner) })

  it('has the tube on both sides, with nothing in between', () => {
    const thick = thicken(tube, null, drawn(40, 30))
    expect(at(thick, 60, 40, CENTER - 4)).toEqual(RED)
    expect(at(thick, 60, 40, CENTER)[3]).toBe(0)
    const [far, , , alpha] = at(thick, 60, 40, CENTER + 4)
    expect(alpha).toBe(255)
    expect(far).toBeLessThan(200)
  })

  it('is solid all the way otherwise', () => {
    const thick = thicken(tube, null, drawn(30))
    for (let z = CENTER - 3; z <= CENTER + 3; z++) expect(at(thick, 60, 40, z)[3]).toBe(255)
  })

  it('is round when the middle is wider than the edges', () => {
    const depths = drawn(30)
    // Den översta raden är smal, så dess närmaste kant ligger längre in.
    for (let x = 0; x < SPRITE.width; x++) depths.outer[30 * SPRITE.width + x] = 10
    const thick = thicken(tube, null, depths)
    expect(at(thick, 60, 30, CENTER - 1)).toEqual(RED)
    expect(at(thick, 60, 31, CENTER - 3)).toEqual(RED)
  })

  it('comes with the site, but not with an uploaded picture', () => {
    expect(depthUrl('/sprites/mc/harley-chopper.png')).toBe('/sprites/mc/djup/harley-chopper.png')
    expect(depthUrl('/api/images/motorcycles/1.png')).toBeNull()
  })
})

describe('the headlight', () => {
  const lamp = { x: 80, y: 20, w: 3, h: 4 }
  const bike = block(60, 18, 20, 8)
  for (let y = 20; y < 24; y++) for (let x = 80; x < 83; x++) bike.set([255, 233, 168, 255], (y * SPRITE.width + x) * 4)

  it('lights up the glass and nothing else', () => {
    const glow = thicken(bike, null, null, lamp)
    expect(at(glow, 81, 22)).toEqual([255, 251, 224, 255])
    expect(at(glow, 70, 22)[3]).toBe(0)
  })

  it('is hidden behind the bike when it faces left', () => {
    expect(mirrorLamp(lamp)).toEqual({ x: 37, y: 20, w: 3, h: 4 })
    const flipped = block(40, 18, 20, 8)
    for (let y = 20; y < 24; y++) for (let x = 37; x < 40; x++) flipped.set([255, 233, 168, 255], (y * SPRITE.width + x) * 4)
    const glow = thicken(flipped, null, null, mirrorLamp(lamp))
    expect(at(glow, 38, 22)[3]).toBe(255)
    expect(at(glow, 42, 21)[3]).toBe(0)
  })
})
