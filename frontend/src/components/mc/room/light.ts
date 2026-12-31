import { lampInRoom, placeNow, type RoomBike } from './bikes'
import { ROOM } from './measures'
import { createLayer, createRoomLayer, Pen } from './pen'
import { AT_HOME, type Ride } from './ride/ride'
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

/** Ljuset över vridplattan när en hoj är ute. */
const STAGE_LIGHT: Pool = { x: 362, y: 340, radiusX: 130, radiusY: 90, color: '#fff6da', strength: 0.6 }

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

/** Här börjar ljuset ta slut, och så här mörkt är det längst in bland de sålda. */
const SHADE = { from: 60, to: -190, strength: 0.3 }

/** Ljuset avtar mjukt åt vänster, så att garaget försvinner in i skuggan utan någon kant. */
function fadeOut(pen: Pen) {
  for (let x = ROOM.left; x < SHADE.from; x += 2) {
    const inside = Math.min(1, (SHADE.from - x) / (SHADE.from - SHADE.to))
    pen.faded(SHADE.strength * inside * inside * (3 - 2 * inside), () => pen.rect(x, 0, 2, ROOM.height, '#070b1c'))
  }
}

/** Rummets grundljus med skenen ovanpå, på en egen canvas. */
function createLightLayer(ambient: string, pools: Pool[], fades: boolean): HTMLCanvasElement | null {
  const layer = createRoomLayer()
  if (!layer) return null
  const pen = new Pen(layer)
  pen.rect(ROOM.left, 0, ROOM.width, ROOM.height, ambient)
  if (fades) fadeOut(pen)
  layer.globalCompositeOperation = 'lighter'
  for (const pool of pools) drawPool(pen, pool)
  return layer.canvas
}

export interface LightLevels {
  /** Taklampan, 0 till 1. */
  power: number
  /** Hur starkt varje hoj lyser, 0 till 1. */
  headlights: ReadonlyMap<string, number>
  /** Strålen följer med hojen. */
  rides: ReadonlyMap<string, Ride>
}

export interface Lighting {
  /** Blandar ljuset, om något har ändrats. Svarar om det var dyrt, alltså när taklampan är på väg att tändas eller släckas. */
  mix: (levels: LightLevels) => boolean
  /** Lägger ljuset över det som redan är ritat. */
  cast: (target: CanvasRenderingContext2D) => void
}

/**
 * Skenen är dyra att rita. Därför finns rummet färdigt både tänt och släckt, och varje strålkastare för sig.
 * De blandas bara om när något ändras.
 */
export function createLighting(style: StyleName, colors: Palette, bikes: RoomBike[], furniture: Pool[]): Lighting | null {
  const always = style === 'NEON' ? [...furniture, ...NEON_FLOOR] : furniture
  const dark = createLightLayer(DARK, always, false)
  const lit = createLightLayer(colors.ambient, [...ceilingPools(colors.lamp), ...always], true)
  const mixed = createRoomLayer()
  const stage = createLayer(STAGE_LIGHT.radiusX * 2, STAGE_LIGHT.radiusY * 2 + 2)
  if (!dark || !lit || !mixed || !stage) return null
  stage.globalCompositeOperation = 'lighter'
  drawPool(new Pen(stage), { ...STAGE_LIGHT, x: STAGE_LIGHT.radiusX, y: STAGE_LIGHT.radiusY })

  const beams = bikes.flatMap((bike) => {
    const { slug, lamp, place } = bike
    if (!lamp) return []
    const { x, y, w, h } = lampInRoom(lamp, place)
    const front = place.facing === 1 ? x + w : x - 2
    const area = { x: place.facing === 1 ? front - 16 : front - BEAM_LENGTH, y: Math.floor(y - 16), width: BEAM_LENGTH + 18, height: 76 }
    const layer = createLayer(area.width, area.height)
    if (!layer) return []
    layer.translate(-area.x, -area.y)
    layer.globalCompositeOperation = 'lighter'
    drawBeam(new Pen(layer), front, y + h / 2, place.facing)
    return [{ slug, bike, canvas: layer.canvas, x: area.x, y: area.y }]
  })

  let mixedFor = ''
  const blend = ({ power, headlights, rides }: LightLevels) => {
    mixed.globalCompositeOperation = 'source-over'
    mixed.globalAlpha = 1
    if (power < 1) mixed.drawImage(dark, ROOM.left, 0)
    mixed.globalAlpha = power
    if (power > 0) mixed.drawImage(lit, ROOM.left, 0)
    mixed.globalCompositeOperation = 'lighter'
    for (const beam of beams) {
      const level = headlights.get(beam.slug) ?? 0
      if (level === 0) continue
      mixed.globalAlpha = level
      const home = beam.bike.place
      const now = placeNow(beam.bike, rides.get(beam.slug) ?? AT_HOME)
      mixed.drawImage(
        beam.canvas,
        Math.round(beam.x + now.x - home.x),
        Math.round(beam.y + now.y - now.lift - home.y + home.lift),
      )
    }
    const out = Math.max(0, ...[...rides.values()].map(({ progress }) => progress))
    if (out > 0) {
      mixed.globalAlpha = out
      mixed.drawImage(stage.canvas, STAGE_LIGHT.x - STAGE_LIGHT.radiusX, STAGE_LIGHT.y - STAGE_LIGHT.radiusY)
    }
  }

  return {
    mix(levels) {
      const { power, headlights, rides } = levels
      const key = [power, ...headlights.values(), ...[...rides.values()].map(({ progress }) => progress)].join()
      if (key === mixedFor) return false
      blend(levels)
      mixedFor = key
      return power > 0 && power < 1
    },
    cast(target) {
      target.globalCompositeOperation = 'multiply'
      target.drawImage(mixed.canvas, ROOM.left, 0)
      target.globalCompositeOperation = 'source-over'
    },
  }
}
