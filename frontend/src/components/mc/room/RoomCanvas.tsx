import { useEffect, useRef } from 'react'
import { useInView } from '../../../hooks/useInView'
import { isMoving, startAnimation, step } from './animation'
import { ROOM } from './measures'
import { createPainter, type RoomContent } from './painter'

interface RoomCanvasProps {
  content: RoomContent
  lampOn: boolean
  /** Hojen man pekar på. */
  highlighted: string | null
  /** Hojen som ska rulla ut på vridplattan. */
  chosen: string | null
  turn: number
  still: boolean
  label: string
}

/** Dammet och skrivaren rör sig så sakta att de klarar sig med färre bildrutor. */
const CALM_FRAME_MS = 30
/** Efter en paus ska inget hoppa. */
const LONGEST_STEP_S = 0.05

/** Rummet i sina egna pixlar. Webbläsaren förstorar det utan att sudda, se Room.css. */
export default function RoomCanvas({ content, lampOn, highlighted, chosen, turn, still, label }: RoomCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const visible = useInView(canvas)
  const animation = useRef(startAnimation())
  const wanted = useRef({ lampOn, highlighted, chosen, turn })
  const redraw = useRef<(() => void) | null>(null)

  useEffect(() => {
    wanted.current = { lampOn, highlighted, chosen, turn }
    redraw.current?.()
  }, [lampOn, highlighted, chosen, turn])

  useEffect(() => {
    const painter = visible && canvas.current ? createPainter(canvas.current, content) : null
    if (!painter) return
    const light = (seconds: number): boolean => {
      animation.current = step(animation.current, wanted.current, content.bikes, seconds, still)
      return painter.light(animation.current)
    }
    const paint = () => painter.paint({
      animation: animation.current, highlighted: wanted.current.highlighted, turn: wanted.current.turn, still,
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
        if (!isMoving(animation.current) && now - last < CALM_FRAME_MS) return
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
