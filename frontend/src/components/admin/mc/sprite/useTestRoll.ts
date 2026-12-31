import { useEffect, useRef, useState } from 'react'
import type { Wheels } from '../../../../api/types'
import { useMediaQuery } from '../../../../hooks/useMediaQuery'
import { spriteTop, STAGE } from '../../../mc/garage/stage'
import { Pen } from '../../../mc/room/pen'
import { drawSpokes } from '../../../mc/room/ride/draw'
import { ROLL_S, rolledAt } from './roll'

/** Provturen på pixelbilden, med samma ekrar som i garaget. Med prefers-reduced-motion står hojen stilla och visar bara ekrarna. */
export function useTestRoll() {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [run, setRun] = useState<{ wheels: Wheels | null } | null>(null)
  const bikeRef = useRef<HTMLDivElement>(null)
  const spokesRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!run) return
    const { wheels } = run
    const bike = bikeRef.current
    const ctx = spokesRef.current?.getContext('2d')
    const pen = ctx && new Pen(ctx)
    let start: number | null = null
    let frame = 0
    const draw = (now: number) => {
      start ??= now
      const seconds = (now - start) / 1000
      const distance = still ? 0 : rolledAt(seconds)
      if (bike) bike.style.transform = `translateX(${(distance / STAGE.width) * 100}%)`
      if (pen) {
        pen.ctx.clearRect(0, 0, STAGE.width, STAGE.height)
        if (wheels) drawSpokes(pen, wheels, distance / wheels.radius, 0, spriteTop(false), 1)
      }
      if (seconds < ROLL_S) frame = requestAnimationFrame(draw)
      else setRun(null)
    }
    frame = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(frame)
      if (bike) bike.style.transform = ''
    }
  }, [run, still])

  return { rolling: run !== null, roll: (wheels: Wheels | null) => setRun({ wheels }), bikeRef, spokesRef }
}
