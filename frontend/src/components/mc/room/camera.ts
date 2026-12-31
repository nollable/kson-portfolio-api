import { type RefObject, useCallback, useLayoutEffect } from 'react'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { ROOM, type Zone, ZONES } from './measures'

/** Samma gräns som i Room.css: då är rummet lika högt som på en dator, och man sveper i sidled. */
const PHONE = '(max-width: 720px)'

/** Så långt rummet ska rullas för att x (i rummets pixlar) ska hamna i mitten, utan att gå utanför kanterna. */
export function scrollLeftFor(x: number, roomWidth: number, viewWidth: number): number {
  const wanted = ((x - ROOM.left) / ROOM.width) * roomWidth - viewWidth / 2
  return Math.max(0, Math.min(roomWidth - viewWidth, wanted))
}

function lookAt(scroller: RefObject<HTMLElement | null>, zone: Zone, behavior: ScrollBehavior): void {
  const element = scroller.current
  element?.scrollTo?.({ left: scrollLeftFor(ZONES[zone], element.scrollWidth, element.clientWidth), behavior })
}

export const usePhone = (): boolean => useMediaQuery(PHONE)

/** Kameran är rummets egen rullning. Svep, tangentbord och knapparna gör därför samma sak. */
export function useCamera(scroller: RefObject<HTMLElement | null>, still: boolean): (zone: Zone) => void {
  const phone = usePhone()
  // Man börjar mitt i garaget, med de sålda till vänster och mancaven till höger. Bredden ändras vid mobilgränsen.
  useLayoutEffect(() => lookAt(scroller, 'workshop', 'instant'), [phone, scroller])
  return useCallback((zone: Zone) => lookAt(scroller, zone, still ? 'instant' : 'smooth'), [scroller, still])
}
