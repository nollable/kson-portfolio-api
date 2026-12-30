import { type PointerEvent, useRef } from 'react'
import type { AdminMotorcycle, Lamp } from '../../../../api/types'
import { spriteUrl } from '../../../mc/garage/garageText'
import { headlight, SPRITE, spriteTop, STAGE } from '../../../mc/garage/stage'
import { boxBetween, isNear, moved, type Point } from './lamp'
import '../../../mc/garage/Garage.css'

interface SpriteStageProps {
  bike: AdminMotorcycle
  lamp: Lamp | null
  /** Lampan i garaget är släckt, så strålkastaren lyser. */
  dark: boolean
  /** Saknas för reservhojen, som inte har någon strålkastare. */
  onLamp?: (lamp: Lamp) => void
}

const TOP = spriteTop(false)

/** Pixelbilden förstorad, i samma rum som i garaget. Strålkastaren flyttas eller ritas om genom att dra. */
export default function SpriteStage({ bike, lamp, dark, onLamp }: SpriteStageProps) {
  const drag = useRef<{ from: Point; grabbed: Lamp | null } | null>(null)
  const light = dark && lamp ? headlight(lamp, false) : null

  const pointAt = (e: PointerEvent<HTMLDivElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect()
    return {
      x: ((e.clientX - box.left) / box.width) * STAGE.width,
      y: ((e.clientY - box.top) / box.height) * STAGE.height - TOP,
    }
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!onLamp || e.button !== 0) return
    // Annars drar webbläsaren i väg med själva bilden.
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const from = pointAt(e)
    drag.current = { from, grabbed: lamp && isNear(lamp, from) ? lamp : null }
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current || !onLamp) return
    const { from, grabbed } = drag.current
    const to = pointAt(e)
    onLamp(grabbed ? moved(grabbed, from, to) : boxBetween(from, to))
  }
  const stop = () => {
    drag.current = null
  }

  return (
    <div className={dark ? 'garage is-dark' : 'garage'}>
      <div className="garage-room">
        <div
          className={onLamp ? 'garage-stage sprite-stage can-place' : 'garage-stage sprite-stage'}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={stop}
          onPointerCancel={stop}
        >
          <img className="garage-sprite" src={spriteUrl(bike)} alt="" width={SPRITE.width} height={SPRITE.height} />
          <svg viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} shapeRendering="crispEdges" aria-hidden="true">
            {light && (
              <>
                <path fill="#ffe9a8" opacity="0.28" d={light.beam} />
                <path fill="#fff3c4" d={light.lamp} />
              </>
            )}
            {lamp && !dark && (
              <rect className="sprite-lamp" x={lamp.x} y={lamp.y + TOP} width={lamp.w} height={lamp.h} />
            )}
          </svg>
        </div>
      </div>
    </div>
  )
}
