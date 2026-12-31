import type { Animation } from './animation'
import { drawBike, placeNow, type RoomBike } from './bikes'
import { drawConfetti } from './extras/confetti'
import { type Extras, extraThings } from './extras/extras'
import { leanOf } from './extras/wheelie'
import { FURNITURE } from './furniture'
import type { Look, Thing } from './furniture/group'
import { createLighting } from './light'
import { ROOM, TURNTABLE } from './measures'
import { createRoomLayer, Pen } from './pen'
import { drawPicture, drawWallPlaces } from './pictures'
import { drawTurntableLights } from './ride/draw'
import { AT_HOME } from './ride/ride'
import { drawExhaust } from './sound/particles'
import type { BikeSprite } from './thick'
import { shownAt, type Wall } from './wall'

/** Allt som finns i rummet. Byts något ritas de stilla lagren om. */
export interface RoomContent {
  look: Look
  bikes: RoomBike[]
  wall: Wall<BikeSprite | null>
  bicycle: BikeSprite | null
}

/** Det som får ändras varje bildruta. */
export interface Frame {
  animation: Animation
  highlighted: string | null
  /** Hur många gånger den sista tavlan har bläddrat. */
  turn: number
  extras: Extras
  /** performance.now(), som tiderna i extras. */
  now: number
  /** Utan damm i luften, för prefers-reduced-motion. */
  still: boolean
}

export interface Painter {
  /** Blandar ljuset. Svarar om det var så dyrt att rummet bör ritas i nästa bildruta. */
  light: (animation: Animation) => boolean
  /** Ritar rummet med ljuset som senast blandades. */
  paint: (frame: Frame) => void
}

function dust(pen: Pen, time: number) {
  pen.faded(0.35, () => {
    for (let i = 0; i < 26; i++) {
      const x = (i * 97 + time * 5) % ROOM.width
      const y = (i * 61 + Math.sin(time * 0.5 + i) * 12 + time * 2 + 12) % (ROOM.height - 40)
      pen.rect(x, y, 1, 1, '#fff')
    }
  })
}

/** Ritar det som står stilla en gång, och ger det som ritar en bildruta. null när webbläsaren inte kan rita. */
export function createPainter(canvas: HTMLCanvasElement, { look, bikes, wall, bicycle }: RoomContent): Painter | null {
  const ctx = canvas.getContext?.('2d', { alpha: false })
  const background = ctx && createRoomLayer()
  const lighting = ctx && createLighting(look.style, look.colors, bikes, FURNITURE.flatMap(({ pools }) => pools?.(look) ?? []))
  if (!ctx || !background || !lighting) return null

  const backgroundPen = new Pen(background)
  for (const group of FURNITURE) group.background?.(backgroundPen, look)
  drawWallPlaces(backgroundPen, wall, look.colors, bicycle)

  const pen = new Pen(ctx)
  ctx.imageSmoothingEnabled = false
  const glows = FURNITURE.flatMap((group) => group.glow?.(look) ?? [])
  const things = FURNITURE.flatMap((group) => group.things?.(look) ?? [])

  const paint = ({ animation, highlighted, turn, extras, now, still }: Frame) => {
    const { time, power, headlights, rides, engine, music, pool } = animation
    const moment = { time, power, music, balls: pool.balls }
    const standing: Thing[] = bikes.map((bike) => {
      const ride = rides.get(bike.slug) ?? AT_HOME
      const running = engine?.slug === bike.slug && engine.until === null
      return {
        // Hojen står framför det som har samma y, till exempel lyften.
        y: placeNow(bike, ride).y + 0.5,
        draw: () => drawBike(pen, bike, headlights.get(bike.slug) ?? 0, look.style === 'NEON', ride, running ? Math.floor(time * 30) % 2 : 0,
          leanOf(extras.wheelie, bike.slug, now)),
      }
    })
    const started = bikes.find(({ slug }) => slug === engine?.slug)
    if (started) standing.push({ y: TURNTABLE.y + 10, draw: () => drawExhaust(pen, engine, started.place, time) })
    ctx.drawImage(background.canvas, 0, 0)
    wall.places.forEach((place, i) => {
      const sprite = shownAt(place, turn)
      if (sprite) drawPicture(pen, i, sprite)
    })
    if ([...rides.values()].some(({ progress }) => progress > 0)) drawTurntableLights(pen, time, look.colors.accent)
    const pointedAt = bikes.find(({ slug }) => slug === highlighted)
    if (pointedAt) pen.rect(pointedAt.place.x - 6, pointedAt.place.y + 4, 122, 3, look.colors.accent)
    for (const thing of [...things, ...extraThings(extras, look.freeSpots[0], now), ...standing].sort((a, b) => a.y - b.y)) thing.draw(pen, moment)
    lighting.cast(ctx)
    for (const glow of glows) glow(pen, moment)
    if (!still && power > 0.3) dust(pen, time)
    drawConfetti(pen, extras.confetti, now, look.colors.accent)
  }
  return { light: (animation) => lighting.mix(animation), paint }
}
