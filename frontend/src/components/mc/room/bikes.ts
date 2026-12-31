import type { Lamp, Wheels } from '../../../api/types'
import { SPRITE } from '../garage/stage'
import type { SpotPlace } from './measures'
import type { Pen } from './pen'
import { drawSpokes } from './ride/draw'
import { placeOnPath, wheelTurn } from './ride/path'
import { AT_HOME, isRolling, type Ride } from './ride/ride'
import { type BikeSprite, CENTER, THICK } from './thick'

export interface RoomBike {
  slug: string
  sprite: BikeSprite
  lamp: Lamp | null
  /** null: hojen rullar utan att hjulen snurrar. */
  wheels: Wheels | null
  /** Hojens egen plats. */
  place: SpotPlace
}

export const placeNow = ({ place }: RoomBike, ride: Ride): SpotPlace =>
  (ride.progress === 0 ? place : placeOnPath(place, ride.progress))

/** Pixelbildens överkant när däcken står på y. */
const topOf = ({ y, lift }: SpotPlace): number => y - lift - 62

/** Strålkastaren i rummet, speglad om hojen tittar åt vänster. */
export function lampInRoom(lamp: Lamp, place: SpotPlace): Lamp {
  const x = place.facing === 1 ? lamp.x : SPRITE.width - lamp.x - lamp.w
  return { ...lamp, x: place.x + x, y: topOf(place) + lamp.y }
}

function shadow(pen: Pen, { from, to }: BikeSprite, { x, y, lift, facing }: SpotPlace) {
  const start = x + (facing === 1 ? from : SPRITE.width - 1 - to)
  for (let row = 0; row < 8; row++) {
    pen.rect(start + row * 1.5 - (row > 5 ? 2 : 0), y - lift - row + 1, to - from + 7, 1, 'rgba(8,10,20,.38)')
  }
}

/** Hojen speglar sig i golvet. */
function reflection({ ctx }: Pen, { flat }: BikeSprite, { x, y, facing }: SpotPlace) {
  ctx.save()
  ctx.globalAlpha = 0.16
  ctx.translate(facing === 1 ? x : x + SPRITE.width, y + 61)
  ctx.scale(facing, -1)
  ctx.drawImage(flat, 0, 0)
  ctx.restore()
}

/** För en hoj utan hjulpunkter. */
const REAR_HUB = { rearX: 22, rearY: 48 }

/** Vrider det som ritas runt bakhjulet. */
function leanBack({ ctx }: Pen, wheels: Wheels | null, place: SpotPlace, lean: number) {
  const { rearX, rearY } = wheels ?? REAR_HUB
  const x = place.x + (place.facing === 1 ? rearX : SPRITE.width - 1 - rearX)
  const y = topOf(place) + rearY
  ctx.translate(x, y)
  ctx.rotate(-lean * place.facing)
  ctx.translate(-x, -y)
}

/**
 * Hojen på sin plats eller på väg. headlight är hur starkt strålkastaren lyser, 0 till 1, shake hur långt ner motorn
 * skakar den, och lean hur mycket den lutar bakåt, i radianer.
 */
export function drawBike(pen: Pen, bike: RoomBike, headlight: number, shiny: boolean, ride: Ride = AT_HOME, shake = 0, lean = 0): void {
  const { sprite, wheels } = bike
  const place = placeNow(bike, ride)
  const { x, y, facing, lift } = place
  const body = { ...place, lift: lift - shake }
  shadow(pen, sprite, place)
  if (shiny) reflection(pen, sprite, place)
  pen.ctx.save()
  if (lean) leanBack(pen, wheels, body, lean)
  const left = Math.round(x) - THICK.left
  const top = Math.round(topOf(body)) - THICK.top
  pen.ctx.drawImage(facing === 1 ? sprite.right : sprite.left, left, top)
  if (wheels && isRolling(ride)) {
    drawSpokes(pen, wheels, wheelTurn(bike.place, place, wheels.radius), x + CENTER, topOf(place) - CENTER, facing)
  }
  const glow = facing === 1 ? sprite.glowRight : sprite.glowLeft
  if (glow && headlight > 0) pen.faded(headlight, () => pen.ctx.drawImage(glow, left, top))
  pen.ctx.restore()
  // Spännbandet på lyften tas av innan hojen rullar.
  if (lift > 0 && ride.progress < 0.05) {
    // Från styret snett ner till lyftens framkant.
    for (let i = 0; i < 44; i++) pen.rect(x + (facing === 1 ? 76 + i * 0.72 : 43 - i * 0.72), y - lift - 44 + i, 2, 1, i === 24 || i === 25 ? '#d8dee8' : '#e0862a')
  }
}
