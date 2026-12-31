import type { Lamp, Wheels } from '../../../api/types'
import { SPRITE } from '../garage/stage'
import type { SpotPlace } from './measures'
import type { Pen } from './pen'
import { drawSpokes } from './ride/draw'
import { placeOnPath, wheelTurn } from './ride/path'
import { AT_HOME, isRolling, type Ride } from './ride/ride'
import { type BikeSprite, THICK } from './thick'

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

/** Hojen på sin plats eller på väg. headlight är hur starkt strålkastaren lyser, 0 till 1, och shake hur långt ner motorn skakar den. */
export function drawBike(pen: Pen, bike: RoomBike, headlight: number, shiny: boolean, ride: Ride = AT_HOME, shake = 0): void {
  const { sprite, lamp, wheels } = bike
  const place = placeNow(bike, ride)
  const { x, y, facing, lift } = place
  const body = { ...place, lift: lift - shake }
  shadow(pen, sprite, place)
  if (shiny) reflection(pen, sprite, place)
  pen.ctx.drawImage(facing === 1 ? sprite.right : sprite.left, Math.round(x), Math.round(topOf(body)) - THICK.top)
  if (wheels && isRolling(ride)) {
    drawSpokes(pen, wheels, wheelTurn(bike.place, place, wheels.radius), x, topOf(place), facing)
  }
  if (lamp && headlight > 0) {
    const shining = lampInRoom(lamp, body)
    pen.faded(headlight, () => pen.rect(shining.x, shining.y, shining.w, shining.h, '#fffbe0'))
  }
  // Spännbandet på lyften tas av innan hojen rullar.
  if (lift > 0 && ride.progress < 0.05) pen.rect(x + 74, y - 52, 1, 50, '#e23a22')
}
