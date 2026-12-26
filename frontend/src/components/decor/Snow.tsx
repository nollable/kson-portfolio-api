import { useRef } from 'react'
import { useInView } from '../../hooks/useInView'

/** Snö bakom hela sidan. Svag bakom texten, tydligare i marginalerna på breda skärmar. */
export default function Snow() {
  const snow = useRef<HTMLDivElement>(null)
  const inView = useInView(snow)
  return (
    <div ref={snow} className={`snow${inView ? '' : ' is-paused'}`} aria-hidden="true">
      <i className="snow-far" />
      <span className="snow-side"><i className="snow-near" /></span>
      <span className="snow-side is-right"><i className="snow-near" /></span>
    </div>
  )
}
