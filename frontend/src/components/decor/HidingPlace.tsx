import type { ReactNode } from 'react'
import { trackClick } from '../../api/stats'

interface HidingPlaceProps {
  label: string
  /** Namnet i statistiken. */
  event: `fun:${string}`
  isOpen: boolean
  onOpen: () => void
  /** Bilden, 22 x 17 pixlar. Det som ska glänta och öppnas har klassen gift-lid. */
  children: ReactNode
}

/** Det som låtsas-CV:t gömmer sig i. Ligger på samma plats som julens paket. */
export default function HidingPlace({ label, event, isOpen, onOpen, children }: HidingPlaceProps) {
  return (
    <button
      type="button"
      className={`gift${isOpen ? ' is-open' : ''}`}
      aria-label={label}
      aria-haspopup="dialog"
      onClick={() => {
        trackClick(event)
        onOpen()
      }}
    >
      <svg viewBox="0 0 22 17" shapeRendering="crispEdges">{children}</svg>
    </button>
  )
}
