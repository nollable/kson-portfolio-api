import type { MouseEvent, ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { trackClick } from '../../api/stats'

interface SectionLinkProps {
  /** Sektionens id på startsidan, t.ex. "projekt". */
  id: string
  children: ReactNode
}

/** Länk till en sektion på startsidan: mjuk scroll om man redan är där, annars vanligt sidbyte. */
export default function SectionLink({ id, children }: SectionLinkProps) {
  const onHome = useLocation().pathname === '/'

  function onClick(e: MouseEvent) {
    trackClick(`nav:${id}`)
    // Ctrl/cmd/shift-klick öppnar en ny flik, då ska den här sidan stå still.
    const section = document.getElementById(id)
    if (!onHome || !section || e.ctrlKey || e.metaKey || e.shiftKey) return
    // Inte via routern: den hoppar direkt till ankaret och avbryter den mjuka scrollen.
    e.preventDefault()
    window.history.replaceState(window.history.state, '', `/#${id}`)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    section.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })
    // Med tangentbord (detail 0) ska nästa Tab fortsätta i sektionen, som med en vanlig ankarlänk.
    if (e.detail === 0) {
      section.tabIndex = -1
      section.focus({ preventScroll: true })
    }
  }

  return <Link viewTransition to={`/#${id}`} onClick={onClick}>{children}</Link>
}
