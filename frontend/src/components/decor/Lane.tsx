import { type ReactNode, type RefObject, useRef } from 'react'
import { useInView } from '../../hooks/useInView'
import './Decor.css'
import './Themes.css'

interface LaneProps {
  /** Temats klass, som sätter hur hög remsan är. */
  className: string
  children: ReactNode
  /** Bara om temat behöver veta när remsan syns (useInView). */
  ref?: RefObject<HTMLDivElement | null>
}

/** Remsan under menyn, där pyntet aldrig ligger över text eller knappar. Står still när den inte syns. */
export default function Lane({ className, children, ref }: LaneProps) {
  const own = useRef<HTMLDivElement>(null)
  const lane = ref ?? own
  const inView = useInView(lane)
  return <div ref={lane} className={`decor-lane is-low ${className}${inView ? '' : ' is-paused'}`}>{children}</div>
}
