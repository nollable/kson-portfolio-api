import { type DragEvent, type MouseEvent, type PointerEvent, useRef } from 'react'

/** Så många pixlar får musen röra sig innan det är ett drag och inte ett klick. */
const SLACK_PX = 5

interface Drag {
  pointerId: number
  x: number
  scrollLeft: number
}

/** Tar tag i rummet med musen och drar det i sidled. Fingrar rullar redan rummet själva. Lägg det som returneras på elementet som rullar. */
export function useMouseDrag(enabled: boolean) {
  const drag = useRef<Drag | null>(null)
  /** Om det senaste trycket blev ett drag. */
  const moved = useRef(false)
  const stop = () => { drag.current = null }
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      moved.current = false
      drag.current = enabled && e.pointerType === 'mouse' && e.button === 0
        ? { pointerId: e.pointerId, x: e.clientX, scrollLeft: e.currentTarget.scrollLeft }
        : null
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const from = drag.current
      if (!from || e.pointerId !== from.pointerId) return
      // Knappen släpptes utanför rummet innan draget hade börjat.
      if (!enabled || !(e.buttons & 1)) return stop()
      const distance = e.clientX - from.x
      if (!moved.current) {
        if (Math.abs(distance) < SLACK_PX) return
        moved.current = true
        // Först nu, annars skulle vanliga klick hamna på rummet i stället för på hojen.
        e.currentTarget.setPointerCapture(e.pointerId)
      }
      e.currentTarget.scrollLeft = from.scrollLeft - distance
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    // Ett drag som börjar på en hoj ska inte välja den. Klick från tangentbordet har detail 0.
    onClickCapture: (e: MouseEvent) => {
      if (!moved.current || e.detail === 0) return
      e.preventDefault()
      e.stopPropagation()
    },
    // Annars drar webbläsaren i länken i stället.
    onDragStart: (e: DragEvent) => e.preventDefault(),
  }
}
