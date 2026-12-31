import { useEffect, useRef } from 'react'
import { useInView } from '../../../hooks/useInView'
import { isMoving, startAnimation, step, type Wanted } from './animation'
import { type Extras, isBusy } from './extras/extras'
import { ROOM } from './measures'
import { createPainter, type RoomContent } from './painter'

interface RoomCanvasProps {
  content: RoomContent
  wanted: Wanted
  /** Hur många gånger den sista tavlan har bläddrat. */
  turn: number
  extras: Extras
  still: boolean
  label: string
}

/** Dammet och skrivaren rör sig så sakta att de klarar sig med färre bildrutor. */
const CALM_FRAME_MS = 30
/** Efter en paus ska inget hoppa. */
const LONGEST_STEP_S = 0.05

/** Rummet i sina egna pixlar. Webbläsaren förstorar det utan att sudda, se Room.css. */
export default function RoomCanvas({ content, wanted: wantedNow, turn, extras, still, label }: RoomCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const visible = useInView(canvas)
  const animation = useRef(startAnimation())
  const wanted = useRef({ ...wantedNow, turn, extras })
  const redraw = useRef<(() => void) | null>(null)

  useEffect(() => {
    wanted.current = { ...wantedNow, turn, extras }
    redraw.current?.()
  }, [wantedNow, turn, extras])

  useEffect(() => {
    const painter = visible && canvas.current ? createPainter(canvas.current, content) : null
    if (!painter) return
    const light = (seconds: number): boolean => {
      animation.current = step(animation.current, wanted.current, content.bikes, seconds, still)
      return painter.light(animation.current)
    }
    const paint = () => painter.paint({
      animation: animation.current, highlighted: wanted.current.highlighted, turn: wanted.current.turn,
      extras: wanted.current.extras, now: performance.now(), still,
    })
    const redrawNow = () => {
      light(0)
      paint()
    }
    redrawNow()
    if (still) {
      // Bara klockan går. Resten ritas om när något ändras.
      redraw.current = redrawNow
      const clock = window.setInterval(redrawNow, 1000)
      return () => {
        redraw.current = null
        window.clearInterval(clock)
      }
    }
    let last = performance.now()
    let lightIsNew = false
    let request = requestAnimationFrame(function tick(now) {
      request = requestAnimationFrame(tick)
      if (!lightIsNew) {
        if (!isMoving(animation.current) && !isBusy(wanted.current.extras, now) && now - last < CALM_FRAME_MS) return
        lightIsNew = light(Math.min(LONGEST_STEP_S, Math.max(0, now - last) / 1000))
        last = now
        // Att tända eller släcka taklampan kostar lika mycket som att rita rummet, så det får en egen bildruta.
        if (lightIsNew) return
      }
      paint()
      lightIsNew = false
    })
    return () => cancelAnimationFrame(request)
  }, [visible, content, still])

  return <canvas ref={canvas} className="room-canvas" width={ROOM.width} height={ROOM.height} role="img" aria-label={label} />
}
