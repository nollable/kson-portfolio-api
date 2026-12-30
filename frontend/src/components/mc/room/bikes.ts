import type { Lamp } from '../../../api/types'
import { SPRITE } from '../garage/stage'
import type { SpotPlace } from './measures'
import type { Pen } from './pen'
import { type BikeSprite, THICK } from './thick'

export interface RoomBike {
  slug: string
  sprite: BikeSprite
  lamp: Lamp | null
  place: SpotPlace
}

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

/** Hojen på sin plats. headlight är hur starkt strålkastaren lyser, 0 till 1. */
export function drawBike(pen: Pen, { sprite, lamp, place }: RoomBike, headlight: number, shiny: boolean): void {
  const { x, y, facing, lift } = place
  shadow(pen, sprite, place)
  if (shiny) reflection(pen, sprite, place)
  pen.ctx.drawImage(facing === 1 ? sprite.right : sprite.left, x, topOf(place) - THICK.top)
  if (lamp && headlight > 0) {
    const shining = lampInRoom(lamp, place)
    pen.faded(headlight, () => pen.rect(shining.x, shining.y, shining.w, shining.h, '#fffbe0'))
  }
  // Spännbandet på lyften.
  if (lift > 0) pen.rect(x + 74, y - 52, 1, 50, '#e23a22')
}
