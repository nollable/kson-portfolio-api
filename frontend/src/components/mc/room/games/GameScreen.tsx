import { useEffect, useRef } from 'react'
import { useInView } from '../../../../hooks/useInView'
import { usePhone } from '../camera'
import { Pen } from '../pen'

interface GameScreenProps {
  width: number
  height: number
  label: string
  /** Spelet står stilla tills panelen är öppen, och medan skärmen är utanför bild. */
  open: boolean
  /** Skärmen får tillbaka fokus när den här ändras, till exempel när man har valt hoj. */
  subject?: string
  /** Räknar fram och ritar en bildruta. Ska vara samma funktion så länge inget har ändrats. */
  frame: (pen: Pen, seconds: number) => void
  onPress?: () => void
}

/** Efter en paus ska inget hoppa. */
const LONGEST_STEP_S = 0.04

/** Skärmen i ett spel. Den får fokus när spelet öppnas, så att tangenterna fungerar direkt. */
export default function GameScreen({ width, height, label, open, subject, frame, onPress }: GameScreenProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const phone = usePhone()
  const inView = useInView(canvas)

  useEffect(() => {
    if (!open) return
    canvas.current?.focus({ preventScroll: true })
    // På mobil ligger spelet under rummet.
    canvas.current?.scrollIntoView?.({ block: phone ? 'center' : 'nearest' })
  }, [open, phone, subject])

  useEffect(() => {
    const ctx = canvas.current?.getContext?.('2d', { alpha: false })
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    const pen = new Pen(ctx)
    frame(pen, 0)
    if (!open || !inView) return
    let last = performance.now()
    let request = requestAnimationFrame(function tick(now) {
      request = requestAnimationFrame(tick)
      frame(pen, Math.min(LONGEST_STEP_S, Math.max(0, now - last) / 1000))
      last = now
    })
    return () => cancelAnimationFrame(request)
  }, [open, inView, frame])

  return (
    <canvas ref={canvas} className="game-screen" width={width} height={height} tabIndex={0} role="application" aria-label={label} data-game=""
      onPointerDown={onPress && ((event) => {
        event.preventDefault()
        event.currentTarget.focus({ preventScroll: true })
        onPress()
      })} />
  )
}
