import type { Wheels } from '../../../api/types'
import { SPRITE } from '../garage/stage'
import { createLayer } from './pen'

/** Så mycket större bilden blir när hojen får djup: 10 åt höger och 8 uppåt. */
export const THICK = { width: SPRITE.width + 10, height: SPRITE.height + 8, top: 8 }

/** De medföljande hojarna har en djupbild var, men inte de som laddats upp i admin. */
export const depthUrl = (url: string): string | null =>
  (url.startsWith('/sprites/mc/') ? url.replace('/sprites/mc/', '/sprites/mc/djup/') : null)

/** Hojen med djup, åt båda hållen, och måtten som skuggan och ljuset behöver. */
export interface BikeSprite {
  flat: HTMLCanvasElement
  right: HTMLCanvasElement
  left: HTMLCanvasElement
  /** Första och sista kolumnen som inte är genomskinlig, när hojen tittar åt höger. */
  from: number
  to: number
}

/** Pixelbilden som RGBA, SPRITE stor. */
type Pixels = Uint8ClampedArray

const isSolid = (pixels: Pixels, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < SPRITE.width && y < SPRITE.height && pixels[(y * SPRITE.width + x) * 4 + 3] > 90

/** Första och sista kolumnen med färg. */
export function solidColumns(pixels: Pixels): { from: number; to: number } {
  let from = SPRITE.width
  let to = 0
  for (let y = 0; y < SPRITE.height; y++) {
    for (let x = 0; x < SPRITE.width; x++) {
      if (!isSolid(pixels, x, y)) continue
      from = Math.min(from, x)
      to = Math.max(to, x)
    }
  }
  return { from, to }
}

const wheelDistance = (wheels: Wheels, x: number, y: number): number =>
  Math.min(Math.hypot(x - wheels.rearX, y - wheels.rearY), Math.hypot(x - wheels.frontX, y - wheels.frontY))

/** Däcket och det som sitter tätt intill. */
const isNearWheel = (wheels: Wheels | null, x: number, y: number): boolean =>
  wheels !== null && wheelDistance(wheels, x, y) < wheels.radius + 6

/** Så långt snett uppåt höger pixeln dras ut. 0: inte alls. */
export function depthAt(pixels: Pixels, wheels: Wheels | null, slim: boolean, x: number, y: number): number {
  if (!isSolid(pixels, x, y)) return 0
  // Ekrarna ska gå att se igenom, så bara däcket får djup.
  if (wheels && wheelDistance(wheels, x, y) <= wheels.radius - 1) return 0
  if (isNearWheel(wheels, x, y)) return slim ? 3 : 4
  const near = [1, 2, 3]
  const thin = near.some((n) => !isSolid(pixels, x, y + n)) && near.some((n) => !isSolid(pixels, x, y - n))
  // Smala rör och styret, som sitter högst upp.
  if (thin || y < 14) return 1
  return slim ? 4 : 5
}

/** Över det här i djupbilden: ett rör som finns på båda sidor om hojen. Resten är hur långt in det bortre sitter. */
const BOTH_SIDES = 100

/** Hur mycket kanten vid pixeln vetter uppåt, 0 till 1. Räknas på ett område, så att sneda kanter inte blir randiga. */
function facesUp(pixels: Pixels, x: number, y: number): number {
  let right = 0
  let up = 0
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (isSolid(pixels, x + dx, y + dy)) continue
      right += dx
      up -= dy
    }
  }
  return up <= 0 ? 0 : up / Math.hypot(right, up)
}

/** Färgen på sidan bakom pixeln: medelvärdet av samma del runt om, så att ljusa och mörka kantpixlar inte blir ränder. */
function sideColor(pixels: Pixels, depths: Uint8Array, index: number): number[] {
  const sum = [0, 0, 0]
  let count = 0
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = (index % SPRITE.width) + dx
      const y = Math.floor(index / SPRITE.width) + dy
      const near = y * SPRITE.width + x
      if (!isSolid(pixels, x, y) || depths[near] !== depths[index]) continue
      for (let i = 0; i < 3; i++) sum[i] += pixels[near * 4 + i]
      count++
    }
  }
  return sum.map((value) => value / Math.max(1, count))
}

/**
 * Lägger djupet bakom den platta bilden. drawn är djupbilden, ett tal per pixel som i docs/mc2/hojar/rita.py.
 * Utan den gissas djupet, så att en uppladdad hoj också fungerar.
 */
export function thicken(pixels: Pixels, wheels: Wheels | null, drawn: Uint8Array | null = null): Pixels {
  const result = new Uint8ClampedArray(THICK.width * THICK.height * 4)
  const { from, to } = solidColumns(pixels)
  const slim = to - from < 90
  const put = (x: number, y: number, [red, green, blue]: Iterable<number>, factor: number) => {
    const target = (y * THICK.width + x) * 4
    result[target] = Math.floor(red * factor)
    result[target + 1] = Math.floor(green * factor)
    result[target + 2] = Math.floor(blue * factor)
    result[target + 3] = 255
  }
  const depths = drawn?.map((depth, i) => (pixels[i * 4 + 3] > 90 ? depth : 0)) ?? new Uint8Array(SPRITE.width * SPRITE.height).map(
    (_, i) => depthAt(pixels, wheels, slim, i % SPRITE.width, Math.floor(i / SPRITE.width)))
  const colors = Array.from(depths, (depth, i) => (depth === 0 ? [] : sideColor(pixels, depths, i)))
  // Bakifrån och fram, så att det närmaste hamnar överst.
  for (let z = THICK.top; z > 0; z--) {
    depths.forEach((depth, i) => {
      const x = i % SPRITE.width
      const y = Math.floor(i / SPRITE.width)
      if (depth > BOTH_SIDES) {
        if (z === depth - BOTH_SIDES) put(x + z, y + THICK.top - z, pixels.subarray(i * 4), 0.66)
      } else if (z <= depth) {
        const side = isNearWheel(wheels, x, y) ? 0.7 : 0.8
        // Den bortre kanten är lite mörkare, så att formen ser rundad ut.
        const end = z === depth && z > 1 ? 0.85 : 1
        put(x + z, y + THICK.top - z, colors[i], (side + (1.18 - side) * facesUp(pixels, x, y)) * end)
      }
    })
  }
  for (let i = 0; i < depths.length; i++) {
    const x = i % SPRITE.width
    const y = Math.floor(i / SPRITE.width)
    if (isSolid(pixels, x, y)) put(x, y + THICK.top, pixels.subarray(i * 4), 1)
  }
  return result
}

export function mirrorWheels(wheels: Wheels): Wheels {
  return { ...wheels, rearX: SPRITE.width - 1 - wheels.rearX, frontX: SPRITE.width - 1 - wheels.frontX }
}

/** depth är djupbilden, om hojen har en. null när webbläsaren inte kan rita. */
export function createBikeSprite(image: CanvasImageSource, wheels: Wheels | null, depth: CanvasImageSource | null = null): BikeSprite | null {
  const flat = createLayer(SPRITE.width, SPRITE.height)
  const mirrored = createLayer(SPRITE.width, SPRITE.height)
  const right = createLayer(THICK.width, THICK.height)
  const left = createLayer(THICK.width, THICK.height)
  if (!flat || !mirrored || !right || !left) return null
  const pixelsOf = (picture: CanvasImageSource, facing: 1 | -1): Pixels => {
    const layer = facing === 1 ? flat : mirrored
    layer.clearRect(0, 0, SPRITE.width, SPRITE.height)
    layer.save()
    if (facing === -1) {
      layer.translate(SPRITE.width, 0)
      layer.scale(-1, 1)
    }
    layer.drawImage(picture, 0, 0, SPRITE.width, SPRITE.height)
    layer.restore()
    return layer.getImageData(0, 0, SPRITE.width, SPRITE.height).data
  }
  const build = (facing: 1 | -1, to: CanvasRenderingContext2D, points: Wheels | null) => {
    const drawn = depth && pixelsOf(depth, facing).filter((_, i) => i % 4 === 0)
    // Sist, så att det är hojen som ligger kvar i flat.
    const pixels = pixelsOf(image, facing)
    const thick = to.createImageData(THICK.width, THICK.height)
    thick.data.set(thicken(pixels, points, drawn && Uint8Array.from(drawn)))
    to.putImageData(thick, 0, 0)
    return pixels
  }
  const pixels = build(1, right, wheels)
  // Speglas före djupet, så att djupet alltid går åt samma håll som i resten av rummet.
  build(-1, left, wheels && mirrorWheels(wheels))
  return { flat: flat.canvas, right: right.canvas, left: left.canvas, ...solidColumns(pixels) }
}
