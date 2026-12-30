import type { WeatherType } from '../../../../api/types'
import type { Pen } from '../pen'
import type { Sky } from './window'

/** Glaset, utan karmen. */
export const GLASS = { x: 454, y: 22, width: 54, height: 50 }

/** Vädren där molnen täcker hela himlen. */
export const isOvercast = (weather: WeatherType | null): boolean => weather !== null && weather !== 'CLEAR'

function sun(pen: Pen) {
  pen.disc(467, 33, 6, 6, '#ffe27a')
}

function moonAndStars(pen: Pen) {
  pen.disc(467, 33, 5, 5, '#eef2f8')
  pen.disc(470, 32, 4, 4, '#0c1230')
  for (const [x, y] of [[458, 26], [477, 28], [486, 38], [492, 27], [501, 33], [504, 25], [461, 43]]) pen.rect(x, y, 1, 1, '#fff')
}

function clouds(pen: Pen, time: number, sky: Sky, dark: boolean) {
  const color = sky === 'night' ? '#2c3450' : dark ? '#5f6d82' : '#d3dce6'
  for (const [start, y, width] of [[0, 27, 18], [26, 33, 14], [46, 25, 20], [64, 38, 16]]) {
    const x = GLASS.x - 22 + ((start + time * 1.5) % 78)
    pen.rect(x, y, width, 4, color)
    pen.rect(x + 3, y - 2, width - 8, 2, color)
  }
}

/** drops fallande pixlar. speed är i pixlar per sekund. */
function falling(pen: Pen, time: number, drops: number, speed: number, height: number, color: string, sway: number) {
  for (let i = 0; i < drops; i++) {
    const x = (i * 23 + Math.sin(time + i) * sway + GLASS.width) % GLASS.width
    const y = (i * 17 + time * speed) % GLASS.height
    pen.rect(GLASS.x + x, GLASS.y + y, 1, height, color)
  }
}

const rain = (pen: Pen, time: number, drops: number) => falling(pen, time, drops, 70, 3, '#a9c8e8', 0)
const snow = (pen: Pen, time: number, flakes: number) => falling(pen, time, flakes, 9, 1, '#fff', 2)

/** Vädret mellan himlen och hustaken. null: bara himlen. */
export function drawWeather(pen: Pen, weather: WeatherType | null, sky: Sky, time: number): void {
  if (weather === null) return
  pen.inside(GLASS.x, GLASS.y, GLASS.width, GLASS.height, () => {
    if (weather === 'CLEAR') {
      if (sky === 'day') sun(pen)
      if (sky === 'night') moonAndStars(pen)
      return
    }
    if (weather !== 'FOG') clouds(pen, time, sky, weather !== 'CLOUDY')
    if (weather === 'RAIN') rain(pen, time, 16)
    if (weather === 'THUNDER') rain(pen, time, 26)
    if (weather === 'SLEET') {
      rain(pen, time, 8)
      snow(pen, time, 8)
    }
    if (weather === 'SNOW') snow(pen, time, 18)
  })
}

/** Dimman ligger framför hustaken. */
export function drawFog(pen: Pen, sky: Sky): void {
  const color = sky === 'night' ? '#4a5470' : '#dfe6ee'
  for (let row = 0; row < GLASS.height; row += 2) {
    pen.faded(0.25 + (row / GLASS.height) * 0.55, () => pen.rect(GLASS.x, GLASS.y + row, GLASS.width, 2, color))
  }
}
