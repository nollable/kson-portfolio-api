import type { Lamp, Wheels } from '../../../api/types'
import { SPRITE } from '../garage/stage'
import { createLayer } from './pen'

/** Hojens mittplan ligger så här många steg in från den platta bilden, så att däckets närmaste sida hamnar på samma ställe som där. */
export const CENTER = 2
/** Så långt från mittplanet når det bredaste, alltså styret. */
const REACH = 9
/** Hur mycket som läggs till runt den platta bilden när hojen får djup. left och top är var den platta bilden börjar. */
export const THICK = {
  left: REACH - CENTER, top: REACH + CENTER, width: SPRITE.width + REACH * 2, height: SPRITE.height + REACH * 2,
}

/** De medföljande hojarna har en djupbild var, men inte de som laddats upp i admin. */
export const depthUrl = (url: string): string | null =>
  (url.startsWith('/sprites/mc/') ? url.replace('/sprites/mc/', '/sprites/mc/djup/') : null)

/** Hojen med djup, åt båda hållen, och måtten som skuggan och ljuset behöver. */
export interface BikeSprite {
  flat: HTMLCanvasElement
  right: HTMLCanvasElement
  left: HTMLCanvasElement
  /** Bara lyktans glas, tänt. Läggs ovanpå right och left. null: hojen har ingen lykta. */
  glowRight: HTMLCanvasElement | null
  glowLeft: HTMLCanvasElement | null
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

/** Djupet för varje pixel, i tiondels steg från mittplanet. Ritas av docs/mc2/hojar/rita.py. */
export interface Depths {
  /** Till ytterkanten. */
  outer: ArrayLike<number>
  /** Till innerkanten. 0: delen är solid. Annars finns den på båda sidor om hojen, som ett gaffelben. */
  inner: ArrayLike<number>
}

/** Var en pixel finns på djupet: det närmaste steget först. En del som finns på båda sidor har två. */
type Range = [near: number, far: number]

function rangesOf({ outer, inner }: Depths, i: number): Range[] {
  const out = outer[i] / 10
  const from = inner[i] / 10
  const near = Math.round(CENTER - out)
  const far = Math.round(CENTER + out)
  return from === 0 ? [[near, far]] : [[near, Math.round(CENTER - from)], [Math.round(CENTER + from), far]]
}

const LIGHT_UP = 1.16
const SIDE = 0.78
const FAR_COPY = 0.68

/** Alla pixlars avstånd. En hoj utan djupbild gissas, från den platta bilden och inåt. */
function allRanges(pixels: Pixels, wheels: Wheels | null, drawn: Depths | null): Range[][] {
  const { from, to } = solidColumns(pixels)
  const slim = to - from < 90
  return Array.from({ length: SPRITE.width * SPRITE.height }, (_, i) => {
    const x = i % SPRITE.width
    const y = Math.floor(i / SPRITE.width)
    if (!isSolid(pixels, x, y)) return []
    return drawn ? rangesOf(drawn, i) : [[0, depthAt(pixels, wheels, slim, x, y)]]
  })
}

/** Hur mycket ytan vetter uppåt, 0 till 1. Räknas på ett område, så att sneda kanter inte blir randiga. */
function facesUp(ranges: Range[][], index: number): number {
  const x = index % SPRITE.width
  const y = Math.floor(index / SPRITE.width)
  const near = ranges[index][0][0]
  let right = 0
  let up = 0
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      const inside = x + dx >= 0 && x + dx < SPRITE.width && y + dy >= 0 && y + dy < SPRITE.height
      const other = inside ? ranges[(y + dy) * SPRITE.width + x + dx][0] : undefined
      // Det som ligger längre in räknas som tomt: där buktar ytan bort.
      if (other && other[0] <= near) continue
      right += dx
      up -= dy
    }
  }
  return up <= 0 ? 0 : up / Math.hypot(right, up)
}

/** Medelvärdet runt om, så att ljuset inte hoppar mellan trappstegen på en sned kant. */
function smoothUp(ranges: Range[][], up: number[], index: number): number {
  let sum = 0
  let count = 0
  for (const row of [-SPRITE.width, 0, SPRITE.width]) {
    for (let i = index + row - 1; i <= index + row + 1; i++) {
      if (!ranges[i]?.length || Math.abs(ranges[i][0][0] - ranges[index][0][0]) > 1) continue
      sum += up[i]
      count++
    }
  }
  return sum / count
}

/** Färgen på sidan bakom pixeln: medelvärdet av samma del runt om, så att ljusa och mörka kantpixlar inte blir ränder. */
function sideColor(pixels: Pixels, ranges: Range[][], index: number): number[] {
  const sum = [0, 0, 0]
  let count = 0
  const x = index % SPRITE.width
  const y = Math.floor(index / SPRITE.width)
  const own = [pixels[index * 4], pixels[index * 4 + 1], pixels[index * 4 + 2]]
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!isSolid(pixels, x + dx, y + dy)) continue
      const near = (y + dy) * SPRITE.width + x + dx
      const difference = Math.max(...own.map((value, i) => Math.abs(value - pixels[near * 4 + i])))
      if (difference > 160 || Math.abs(ranges[near][0][0] - ranges[index][0][0]) > 1) continue
      for (let i = 0; i < 3; i++) sum[i] += pixels[near * 4 + i]
      count++
    }
  }
  return sum.map((value) => value / count)
}

const GLOW = [255, 251, 224]
/** Glaset är gulvitt. Kupan runt det är grå eller svart. */
const isGlass = (pixels: Pixels, i: number, x: number, y: number, lamp: Lamp): boolean =>
  x >= lamp.x - 1 && x <= lamp.x + lamp.w && y >= lamp.y - 3 && y < lamp.y + lamp.h + 3
  && pixels[i * 4] > 200 && pixels[i * 4] - pixels[i * 4 + 2] > 20

/**
 * Ger den platta bilden djup, snett uppåt höger. Utan drawn gissas det, så att en uppladdad hoj också fungerar.
 * Med lamp blir det bara lyktans glas, tänt, med det som skymmer det bortskuret.
 */
export function thicken(pixels: Pixels, wheels: Wheels | null, drawn: Depths | null = null, lamp: Lamp | null = null): Pixels {
  const result = new Uint8ClampedArray(THICK.width * THICK.height * 4)
  const ranges = allRanges(pixels, wheels, drawn)
  const up = ranges.map((own, i) => (own.length === 0 ? 0 : facesUp(ranges, i)))
  const looks = ranges.map((own, i) => {
    if (own.length === 0) return null
    const x = i % SPRITE.width
    const y = Math.floor(i / SPRITE.width)
    const side = !drawn && isNearWheel(wheels, x, y) ? 0.7 : SIDE
    return {
      own, x, y,
      front: [pixels[i * 4], pixels[i * 4 + 1], pixels[i * 4 + 2]],
      side: sideColor(pixels, ranges, i),
      light: side + (LIGHT_UP - side) * smoothUp(ranges, up, i),
      glass: lamp !== null && isGlass(pixels, i, x, y, lamp),
    }
  })
  const put = (x: number, y: number, [red, green, blue]: number[], factor: number, alpha: number) => {
    const target = (y * THICK.width + x) * 4
    result[target] = Math.floor(red * factor)
    result[target + 1] = Math.floor(green * factor)
    result[target + 2] = Math.floor(blue * factor)
    result[target + 3] = alpha
  }
  // Bakifrån och fram, så att det närmaste hamnar överst.
  for (let z = CENTER + REACH; z >= CENTER - REACH; z--) {
    for (const look of looks) {
      if (!look) continue
      const at = look.own.findIndex(([near, far]) => z >= near && z <= far)
      if (at < 0) continue
      const x = look.x + THICK.left + z
      const y = look.y + THICK.top - z
      const isFront = z === look.own[at][0]
      if (lamp) {
        put(x, y, GLOW, 1, look.glass ? 255 : 0)
        if (!isFront) put(x, y + 1, GLOW, 1, look.glass ? 255 : 0)
        continue
      }
      const factor = (isFront ? 1 : look.light) * (at > 0 ? FAR_COPY : 1)
      put(x, y, isFront ? look.front : look.side, factor, 255)
      // Steget snett uppåt lämnar annars hål i ytor som lutar åt andra hållet.
      if (!isFront) put(x, y + 1, look.side, factor, 255)
    }
  }
  return result
}

export function mirrorWheels(wheels: Wheels): Wheels {
  return { ...wheels, rearX: SPRITE.width - 1 - wheels.rearX, frontX: SPRITE.width - 1 - wheels.frontX }
}

export const mirrorLamp = (lamp: Lamp): Lamp => ({ ...lamp, x: SPRITE.width - lamp.x - lamp.w })

/** Djupbilden: rött är ytterkanten och grönt innerkanten. */
const readDepths = (picture: Pixels): Depths => ({
  outer: picture.filter((_, i) => i % 4 === 0),
  inner: picture.filter((_, i) => i % 4 === 1),
})

export interface SpriteParts {
  wheels: Wheels | null
  lamp: Lamp | null
  /** Bilden med djupet. null: det gissas. */
  depth: CanvasImageSource | null
}

/** null när webbläsaren inte kan rita. */
export function createBikeSprite(image: CanvasImageSource, { wheels, lamp, depth }: SpriteParts): BikeSprite | null {
  const flat = createLayer(SPRITE.width, SPRITE.height)
  const mirrored = createLayer(SPRITE.width, SPRITE.height)
  if (!flat || !mirrored) return null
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
  const canvasOf = (pixels: Pixels): HTMLCanvasElement | null => {
    const layer = createLayer(THICK.width, THICK.height)
    if (!layer) return null
    const thick = layer.createImageData(THICK.width, THICK.height)
    thick.data.set(pixels)
    layer.putImageData(thick, 0, 0)
    return layer.canvas
  }
  // Speglas före djupet, så att djupet alltid går åt samma håll som i resten av rummet.
  const build = (facing: 1 | -1) => {
    const drawn = depth && readDepths(pixelsOf(depth, facing))
    // Sist, så att det är hojen som ligger kvar i flat.
    const pixels = pixelsOf(image, facing)
    const points = facing === 1 ? wheels : wheels && mirrorWheels(wheels)
    const light = facing === 1 ? lamp : lamp && mirrorLamp(lamp)
    return { pixels, body: canvasOf(thicken(pixels, points, drawn)), glow: light && canvasOf(thicken(pixels, points, drawn, light)) }
  }
  const right = build(1)
  const left = build(-1)
  if (!right.body || !left.body) return null
  return {
    flat: flat.canvas, right: right.body, left: left.body, glowRight: right.glow, glowLeft: left.glow, ...solidColumns(right.pixels),
  }
}
