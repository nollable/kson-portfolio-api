import { type RoomBike, lampInRoom } from './bikes'
import { ROOM } from './measures'
import { createLayer, createRoomLayer, Pen } from './pen'
import type { Palette, StyleName } from './styles'

/** Ett runt sken. x och y är mitten. */
export interface Pool {
  x: number
  y: number
  radiusX: number
  radiusY: number
  color: string
  strength: number
}

/** Det svaga ljuset som finns kvar när taklampan är släckt. */
const DARK = '#28305a'
const HEADLIGHT = '#ffe9a8'
const BEAM_LENGTH = 150
/** Skenet byggs av så här många ringar, så att det får pixliga kanter. */
const RINGS = 12

const ceilingPools = (color: string): Pool[] => [
  { x: 165, y: 150, radiusX: 240, radiusY: 210, color, strength: 0.72 },
  { x: 365, y: 150, radiusX: 250, radiusY: 260, color, strength: 0.72 },
  { x: 565, y: 150, radiusX: 240, radiusY: 210, color, strength: 0.72 },
  { x: 930, y: 170, radiusX: 260, radiusY: 230, color, strength: 0.72 },
]

/** Det blå skenet på golvet i neonstilen. */
const NEON_FLOOR: Pool[] = [90, 640].map(
  (x) => ({ x, y: 400, radiusX: 200, radiusY: 70, color: '#38d6ff', strength: 0.5 }),
)

function drawPool(pen: Pen, { x, y, radiusX, radiusY, color, strength }: Pool) {
  pen.faded(strength / RINGS, () => {
    for (let ring = RINGS; ring > 0; ring--) {
      const height = (radiusY * ring) / RINGS
      for (let row = Math.ceil(-height); row <= height; row += 2) {
        const half = Math.floor((Math.sqrt(1 - (row / height) ** 2) * radiusX * ring) / RINGS)
        pen.rect(x - half, y + row, half * 2, 2, color)
      }
    }
  })
}

/** Strålen är starkast vid lampan och lutar neråt mot golvet. */
function drawBeam(pen: Pen, x: number, y: number, facing: 1 | -1) {
  for (let i = 0; i < BEAM_LENGTH; i += 2) {
    const height = Math.floor(3 + i * 0.28)
    pen.faded(0.75 * (1 - i / BEAM_LENGTH), () => {
      pen.rect(x + i * facing, y - height / 2 + Math.floor(i * 0.18), 2, height, HEADLIGHT)
    })
  }
  drawPool(pen, { x, y, radiusX: 14, radiusY: 14, color: HEADLIGHT, strength: 0.8 })
}

/** Rummets grundljus med skenen ovanpå, på en egen canvas. */
function createLightLayer(ambient: string, pools: Pool[]): HTMLCanvasElement | null {
  const layer = createRoomLayer()
  if (!layer) return null
  const pen = new Pen(layer)
  pen.rect(0, 0, ROOM.width, ROOM.height, ambient)
  layer.globalCompositeOperation = 'lighter'
  for (const pool of pools) drawPool(pen, pool)
  return layer.canvas
}

export interface Lighting {
  /** Blandar ljuset, om något har ändrats. headlights är hur starkt varje hoj lyser, 0 till 1. Svarar om det behövdes. */
  mix: (power: number, headlights: ReadonlyMap<string, number>) => boolean
  /** Lägger ljuset över det som redan är ritat. */
  cast: (target: CanvasRenderingContext2D) => void
}

/**
 * Skenen är dyra att rita. Därför finns rummet färdigt både tänt och släckt, och varje strålkastare för sig.
 * De blandas bara om när något ändras.
 */
export function createLighting(style: StyleName, colors: Palette, bikes: RoomBike[], furniture: Pool[]): Lighting | null {
  const always = style === 'NEON' ? [...furniture, ...NEON_FLOOR] : furniture
  const dark = createLightLayer(DARK, always)
  const lit = createLightLayer(colors.ambient, [...ceilingPools(colors.lamp), ...always])
  const mixed = createRoomLayer()
  if (!dark || !lit || !mixed) return null

  const beams = bikes.flatMap(({ slug, lamp, place }) => {
    if (!lamp) return []
    const { x, y, w, h } = lampInRoom(lamp, place)
    const front = place.facing === 1 ? x + w : x - 2
    const area = { x: place.facing === 1 ? front - 16 : front - BEAM_LENGTH, y: Math.floor(y - 16), width: BEAM_LENGTH + 18, height: 76 }
    const layer = createLayer(area.width, area.height)
    if (!layer) return []
    layer.translate(-area.x, -area.y)
    layer.globalCompositeOperation = 'lighter'
    drawBeam(new Pen(layer), front, y + h / 2, place.facing)
    return [{ slug, canvas: layer.canvas, x: area.x, y: area.y }]
  })

  let mixedFor = ''
  const blend = (power: number, headlights: ReadonlyMap<string, number>) => {
    mixed.globalCompositeOperation = 'source-over'
    mixed.globalAlpha = 1
    if (power < 1) mixed.drawImage(dark, 0, 0)
    mixed.globalAlpha = power
    if (power > 0) mixed.drawImage(lit, 0, 0)
    mixed.globalCompositeOperation = 'lighter'
    for (const beam of beams) {
      const level = headlights.get(beam.slug) ?? 0
      if (level === 0) continue
      mixed.globalAlpha = level
      mixed.drawImage(beam.canvas, beam.x, beam.y)
    }
  }

  return {
    mix(power, headlights) {
      const key = [power, ...headlights.values()].join()
      if (key === mixedFor) return false
      blend(power, headlights)
      mixedFor = key
      return true
    },
    cast(target) {
      target.globalCompositeOperation = 'multiply'
      target.drawImage(mixed.canvas, 0, 0)
      target.globalCompositeOperation = 'source-over'
    },
  }
}
