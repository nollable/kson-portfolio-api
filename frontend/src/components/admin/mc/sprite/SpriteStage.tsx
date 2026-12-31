import { type PointerEvent, type RefObject, useRef } from 'react'
import type { AdminMotorcycle, Lamp, Wheels } from '../../../../api/types'
import { spriteUrl } from '../../../mc/garage/garageText'
import { headlight, SPRITE, spriteTop, STAGE } from '../../../mc/garage/stage'
import { boxBetween, isNear, moved, type Point } from './lamp'
import { draggedWheels, type Grip, gripAt } from './wheels'
import '../../../mc/garage/Garage.css'

interface SpriteStageProps {
  bike: AdminMotorcycle
  lamp: Lamp | null
  /** Lampan i garaget är släckt, så strålkastaren lyser. */
  dark: boolean
  /** Saknas för reservhojen, som inte har någon strålkastare, och när hjulen placeras. */
  onLamp?: (lamp: Lamp) => void
  /** Hjulen, när det är de som placeras. */
  wheels: Wheels | null
  onWheels?: (wheels: Wheels) => void
  /** Hojen provrullar, så inget går att flytta. */
  rolling: boolean
  bikeRef: RefObject<HTMLDivElement | null>
  spokesRef: RefObject<HTMLCanvasElement | null>
}

type Drag =
  | { from: Point; lamp: Lamp | null }
  | { from: Point; wheels: Wheels; grip: Grip }

const TOP = spriteTop(false)

/** Pixelbilden förstorad, i samma rum som i garaget. Strålkastaren och hjulen flyttas genom att dra. */
export default function SpriteStage({ bike, lamp, dark, onLamp, wheels, onWheels, rolling, bikeRef, spokesRef }: SpriteStageProps) {
  const drag = useRef<Drag | null>(null)
  const canPlace = !rolling && Boolean(onLamp || (onWheels && wheels))
  const light = dark && lamp ? headlight(lamp, false) : null

  const pointAt = (e: PointerEvent<HTMLDivElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) / box.width) * STAGE.width,
      y: ((e.clientY - box.top) / box.height) * STAGE.height - TOP,
    }
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!canPlace || e.button !== 0) return
    // Annars drar webbläsaren i väg med själva bilden.
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const from = pointAt(e)
    if (onLamp) drag.current = { from, lamp: lamp && isNear(lamp, from) ? lamp : null }
    const grip = !onLamp && wheels && gripAt(wheels, from)
    if (grip) drag.current = { from, wheels, grip }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const held = drag.current
    if (!held) return
    const to = pointAt(e)
    if ('grip' in held) onWheels?.(draggedWheels(held.wheels, held.grip, held.from, to))
    else onLamp?.(held.lamp ? moved(held.lamp, held.from, to) : boxBetween(held.from, to))
  }
  const stop = () => {
    drag.current = null
  }

  return (
    <div className={dark ? 'garage is-dark' : 'garage'}>
      <div className="garage-room">
        <div
          className={canPlace ? 'garage-stage sprite-stage can-place' : 'garage-stage sprite-stage'}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <div ref={bikeRef} className="sprite-bike">
            <img className="garage-sprite" src={spriteUrl(bike)} alt="" width={SPRITE.width} height={SPRITE.height} />
            <svg viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} shapeRendering="crispEdges" aria-hidden="true">
              {light && (
                <>
                  <path fill="#ffe9a8" opacity="0.28" d={light.beam} />
                  <path fill="#fff3c4" d={light.lamp} />
                </>
              )}
              {lamp && !dark && !onWheels && (
                <rect className="sprite-lamp" x={lamp.x} y={lamp.y + TOP} width={lamp.w} height={lamp.h} />
              )}
              {wheels && onWheels && !rolling && (
                // Navet är mitten av en pixel.
                [[wheels.rearX, wheels.rearY], [wheels.frontX, wheels.frontY]].map(([x, y], i) => (
                  <g key={i} className="sprite-wheel" shapeRendering="auto">
                    <circle cx={x + 0.5} cy={y + TOP + 0.5} r={wheels.radius} />
                    <path d={`M${x - 1.5} ${y + TOP + 0.5}h4M${x + 0.5} ${y + TOP - 1.5}v4`} />
                  </g>
                ))
              )}
            </svg>
            {rolling && <canvas ref={spokesRef} width={STAGE.width} height={STAGE.height} aria-hidden="true" />}
          </div>
        </div>
      </div>
    </div>
  )
}
