import type { CSSProperties } from 'react'
import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'
import { BIG_FIREWORKS, burst, CYCLE_S, type Firework, FIREWORKS, SKYLINE } from './fireworks'
import Lane from './Lane'
import PixelImage from './PixelImage'
import Tile from './Tile'

function Rocket({ at, up, color, start }: Firework) {
  const { small, middle, large } = burst(color)
  const style = { left: at, '--up': up, '--cycle': `${CYCLE_S}s`, '--start': `${start}s` } as CSSProperties
  return (
    <svg className="firework" style={style} viewBox="0 0 17 17" shapeRendering="crispEdges">
      <path className="firework-rocket" fill={color} d="M8 8h1v3h-1z" />
      <PixelImage art={small} className="firework-small" />
      <PixelImage art={middle} className="firework-middle" />
      <PixelImage art={large} className="firework-large" />
    </svg>
  )
}

/** Nyår: fyrverkerier över staden under menyn, och större i marginalerna på breda skärmar. */
export default function NewYear() {
  const sky = useRef<HTMLDivElement>(null)
  const inView = useInView(sky)
  return (
    <>
      <div ref={sky} className={`snow${inView ? '' : ' is-paused'}`} aria-hidden="true">
        <span className="snow-side"><Rocket {...BIG_FIREWORKS[0]} /></span>
        <span className="snow-side is-right"><Rocket {...BIG_FIREWORKS[1]} /></span>
      </div>
      <Lane className="is-new-year">
        <div aria-hidden="true">
          {FIREWORKS.map((firework) => <Rocket key={firework.at} {...firework} />)}
          <Tile tile={SKYLINE} />
        </div>
      </Lane>
    </>
  )
}
