import type { GarageItem, GarageSpot, WeatherType } from '../../../../api/types'
import type { Decor } from '../decor/decor'
import type { Ball } from '../games/pool'
import type { Pool } from '../light'
import { createLayer, Pen } from '../pen'
import type { Period } from '../sound/particles'
import type { Palette, StyleName } from '../styles'
import type { BikeSprite } from '../thick'
import type { Sky } from './window'

/** Det som bestämmer hur rummet ser ut. Ändras något av det ritas möblerna om. */
export interface Look {
  style: StyleName
  colors: Palette
  sky: Sky
  /** null: vädret är okänt eller avstängt. */
  weather: WeatherType | null
  /** Pyntet för temat. null: inget pynt. */
  decor: Decor | null
  /** Hojen i spelet på tv:n. null tills bilden har laddats. */
  rider: BikeSprite | null
  /** Om prylen är på i admin. */
  has: (item: GarageItem) => boolean
  freeSpots: GarageSpot[]
}

/** Det som ändras mellan två bildrutor. */
export interface Moment {
  /** Sekunder sedan rummet öppnades. Står stilla med prefers-reduced-motion. */
  time: number
  /** Taklampan: 0 är släckt och 1 är tänd. */
  power: number
  music: Period | null
  /** Bollarna på biljardbordet. */
  balls: Ball[]
}

/** En sak på golvet. Saker med större y står närmare och ritas senare. */
export interface Thing {
  y: number
  draw: (pen: Pen, moment: Moment) => void
}

/** En grupp av möbler. En ny grupp läggs till i furniture/index.ts. */
export interface FurnitureGroup {
  /** På väggen och golvet, bakom alla saker. Ritas en gång. */
  background?: (pen: Pen, look: Look) => void
  things?: (look: Look) => Thing[]
  /** Eget ljus, som finns även när taklampan är släckt. */
  pools?: (look: Look) => Pool[]
  /** Det som lyser själv, ovanpå ljuset. Svaret ritar varje bildruta. */
  glow?: (look: Look) => (pen: Pen, moment: Moment) => void
}

interface Area { x: number; y: number; width: number; height: number }

/** En sak som aldrig rör sig. Den ritas en gång på en egen canvas, som sedan bara läggs dit. */
export function stillThing(y: number, area: Area, draw: (pen: Pen) => void): Thing {
  const layer = createLayer(area.width, area.height)
  if (!layer) return { y, draw }
  layer.translate(-area.x, -area.y)
  draw(new Pen(layer))
  return { y, draw: (pen) => pen.ctx.drawImage(layer.canvas, area.x, area.y) }
}
