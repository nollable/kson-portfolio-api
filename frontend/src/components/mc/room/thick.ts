import type { Wheels } from '../../../api/types'
import { SPRITE } from '../garage/stage'
import { createLayer } from './pen'

/** Så mycket större bilden blir när hojen får djup: 10 åt höger och 8 uppåt. */
export const THICK = { width: SPRITE.width + 10, height: SPRITE.height + 8, top: 8 }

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

/** Lägger djupet bakom den platta bilden, så att varje hoj fungerar utan extra bilder. */
export function thicken(pixels: Pixels, wheels: Wheels | null): Pixels {
  const result = new Uint8ClampedArray(THICK.width * THICK.height * 4)
  const { from, to } = solidColumns(pixels)
  const slim = to - from < 90
  const put = (x: number, y: number, source: number, factor: number) => {
    const target = (y * THICK.width + x) * 4
    for (let i = 0; i < 3; i++) result[target + i] = Math.floor(pixels[source + i] * factor)
    result[target + 3] = 255
  }
  const depths = new Uint8Array(SPRITE.width * SPRITE.height)
  for (let i = 0; i < depths.length; i++) {
    depths[i] = depthAt(pixels, wheels, slim, i % SPRITE.width, Math.floor(i / SPRITE.width))
  }
  // Bakifrån och fram, så att det närmaste hamnar överst.
  for (let z = Math.max(...depths); z > 0; z--) {
    depths.forEach((depth, i) => {
      if (z > depth) return
      const x = i % SPRITE.width
      const y = Math.floor(i / SPRITE.width)
      const topEdge = !isSolid(pixels, x, y - 1) && !isSolid(pixels, x - 1, y - 1)
      put(x + z, y + THICK.top - z, i * 4, topEdge ? 1.18 : isNearWheel(wheels, x, y) ? 0.7 : 0.8)
    })
  }
  for (let i = 0; i < depths.length; i++) {
    const x = i % SPRITE.width
    const y = Math.floor(i / SPRITE.width)
    if (isSolid(pixels, x, y)) put(x, y + THICK.top, i * 4, 1)
  }
  return result
}

export function mirrorWheels(wheels: Wheels): Wheels {
  return { ...wheels, rearX: SPRITE.width - 1 - wheels.rearX, frontX: SPRITE.width - 1 - wheels.frontX }
}

/** null när webbläsaren inte kan rita. */
export function createBikeSprite(image: CanvasImageSource, wheels: Wheels | null): BikeSprite | null {
  const flat = createLayer(SPRITE.width, SPRITE.height)
  const mirrored = createLayer(SPRITE.width, SPRITE.height)
  const right = createLayer(THICK.width, THICK.height)
  const left = createLayer(THICK.width, THICK.height)
  if (!flat || !mirrored || !right || !left) return null
  flat.drawImage(image, 0, 0, SPRITE.width, SPRITE.height)
  mirrored.scale(-1, 1)
  mirrored.drawImage(flat.canvas, -SPRITE.width, 0)
  const build = (from: CanvasRenderingContext2D, to: CanvasRenderingContext2D, points: Wheels | null) => {
    const { data } = from.getImageData(0, 0, SPRITE.width, SPRITE.height)
    const thick = to.createImageData(THICK.width, THICK.height)
    thick.data.set(thicken(data, points))
    to.putImageData(thick, 0, 0)
    return data
  }
  const pixels = build(flat, right, wheels)
  // Speglas före djupet, så att djupet alltid går åt samma håll som i resten av rummet.
  build(mirrored, left, wheels && mirrorWheels(wheels))
  return { flat: flat.canvas, right: right.canvas, left: left.canvas, ...solidColumns(pixels) }
}
