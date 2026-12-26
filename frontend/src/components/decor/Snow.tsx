import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'
import type { PixelTile } from './pixels'

interface SnowProps {
  /** Det som faller i stället för snö: litet bakom texten, och större i marginalerna. Rutorna är 360 px, som snöns. */
  far?: PixelTile
  near?: PixelTile
  light?: boolean
}

/** Snö, kronblad eller löv bakom hela sidan. Svagt bakom texten, tydligare i marginalerna på breda skärmar. */
export default function Snow({ far, near, light = false }: SnowProps) {
  const snow = useRef<HTMLDivElement>(null)
  const inView = useInView(snow)
  const nearStyle = near && { backgroundImage: near.image }
  return (
    <div ref={snow} className={`snow${light ? ' is-light' : ''}${inView ? '' : ' is-paused'}`} aria-hidden="true">
      <i className="snow-far" style={far && { backgroundImage: far.image }} />
      <span className="snow-side"><i className="snow-near" style={nearStyle} /></span>
      <span className="snow-side is-right"><i className="snow-near" style={nearStyle} /></span>
    </div>
  )
}
