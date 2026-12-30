import { SPRITE } from '../garage/stage'
import { PICTURE, WALL_PLACES } from './measures'
import { type Pen, shade } from './pen'
import type { Palette } from './styles'
import type { BikeSprite } from './thick'
import type { Wall } from './wall'

const STEEL = '#8593a8'

function frame(pen: Pen, x: number, wood: string) {
  pen.rect(x, PICTURE.y, PICTURE.width, PICTURE.height, shade(wood, 0.8))
  pen.rect(x + 3, PICTURE.y + 3, 122, 68, '#c3cddb')
  pen.rect(x + 3, PICTURE.y + 59, 122, 12, '#a9b5c6')
  // Mässingsskylten.
  pen.rect(x + 44, PICTURE.y + 76, 40, 6, '#d9b45a')
}

/** En krok och en streckad ruta där nästa tavla ska hänga. */
function emptyPlace(pen: Pen, x: number) {
  const { y, width, height } = PICTURE
  pen.rect(x + 62, y + 10, 4, 3, STEEL)
  pen.faded(0.25, () => {
    for (let k = 0; k < width; k += 8) {
      pen.rect(x + k, y, 4, 1, '#fff')
      pen.rect(x + k, y + height - 1, 4, 1, '#fff')
    }
    for (let k = 0; k < height; k += 8) {
      pen.rect(x, y + k, 1, 4, '#fff')
      pen.rect(x + width - 1, y + k, 1, 4, '#fff')
    }
  })
}

function hangingBicycle(pen: Pen, x: number, sprite: BikeSprite) {
  for (const hook of [x + 34, x + 86]) {
    pen.rect(hook, 24, 3, 12, STEEL)
    pen.rect(hook - 3, 34, 9, 3, STEEL)
  }
  // Skuggan på väggen.
  pen.faded(0.25, () => pen.ctx.drawImage(sprite.right, x + 10, 24))
  pen.ctx.drawImage(sprite.right, x + 4, 18)
}

/** Ramarna, de tomma platserna och cykeln. Ritas en gång. bicycle är null tills bilden har laddats. */
export function drawWallPlaces<T>(pen: Pen, wall: Wall<T>, colors: Palette, bicycle: BikeSprite | null): void {
  wall.places.forEach((place, i) => {
    const x = WALL_PLACES[i]
    const borrowed = wall.bicycle && i === WALL_PLACES.length - 1
    if (place.length > 0) frame(pen, x, colors.wood)
    else if (!borrowed) emptyPlace(pen, x)
    else if (bicycle) hangingBicycle(pen, x, bicycle)
  })
}

/** Hojen i tavlan. Ritas varje bildruta, eftersom den sista tavlan bläddrar. */
export function drawPicture(pen: Pen, place: number, sprite: BikeSprite): void {
  pen.ctx.drawImage(sprite.flat, WALL_PLACES[place] + 4, PICTURE.y + 6, SPRITE.width, SPRITE.height)
}
