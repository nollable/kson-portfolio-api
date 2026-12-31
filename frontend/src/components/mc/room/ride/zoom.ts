import { type CSSProperties, type RefObject, useLayoutEffect, useState } from 'react'
import { ROOM, TURNTABLE } from '../measures'

export const ZOOM = 1.75

/** Var i bild vridplattan hamnar i sidled: till vänster om panelen på dator, i mitten på mobil. */
const STAGE_AT = { computer: 0.27, phone: 0.5 }

/**
 * Så flyttas rummet när kameran åker in, i procent av rummets bredd och höjd. Golvet hamnar i nederkanten.
 * scrolled och view är hur långt rummet är rullat och hur mycket som syns, som andel av bredden.
 */
export function zoomTransform(scrolled: number, view: number, phone: boolean): string {
  const at = scrolled + view * (phone ? STAGE_AT.phone : STAGE_AT.computer)
  // Kameran får inte visa något utanför rummets kanter.
  const x = Math.min(scrolled, Math.max(scrolled + view - ZOOM, at - ((TURNTABLE.x - ROOM.left) / ROOM.width) * ZOOM))
  return `translate(${(x * 100).toFixed(3)}%, ${(1 - ZOOM) * 100}%) scale(${ZOOM})`
}

/** Stilen på rummet medan en hoj är ute. Utan hoj ute är den tom, och då glider kameran tillbaka. */
export function useZoom(scroller: RefObject<HTMLElement | null>, zoomed: boolean, phone: boolean): CSSProperties {
  const [transform, setTransform] = useState<string>()
  useLayoutEffect(() => {
    if (!zoomed) return
    const measure = () => {
      const element = scroller.current
      const room = element?.firstElementChild
      if (!element || !(room instanceof HTMLElement) || !room.offsetWidth) return
      setTransform(zoomTransform(element.scrollLeft / room.offsetWidth, element.clientWidth / room.offsetWidth, phone))
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [scroller, zoomed, phone])
  return zoomed ? { transform } : {}
}
