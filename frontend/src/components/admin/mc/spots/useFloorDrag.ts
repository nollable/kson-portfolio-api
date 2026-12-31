import { type MouseEvent, type PointerEvent, useRef, useState } from 'react'
import type { GarageSpot } from '../../../../api/types'

/** En plats på golvet, eller null för rutan med hojarna utan plats. */
export type Target = GarageSpot | null

interface Drag {
  slug: string
  x: number
  y: number
  /** undefined när hojen är utanför alla platser. */
  over: Target | undefined
}

/** Så långt pekaren får flytta sig, i pixlar, innan det är ett drag och inte ett tryck. */
const SLACK = 6

/** Drar en hoj till en annan plats med mus eller finger. Ett kort tryck blir ett vanligt klick. */
export function useFloorDrag(onDrop: (slug: string, target: Target) => void, disabled: boolean) {
  const places = useRef(new Map<Target, HTMLElement>())
  const start = useRef<{ slug: string; x: number; y: number } | null>(null)
  /** Webbläsaren skickar ett klick även efter ett drag. */
  const dragged = useRef(false)
  const [drag, setDrag] = useState<Drag | null>(null)

  const placeRef = (target: Target) => (element: HTMLElement | null) => {
    if (element) places.current.set(target, element)
    else places.current.delete(target)
  }

  const targetAt = (x: number, y: number): Target | undefined =>
    [...places.current].find(([, element]) => {
      const box = element.getBoundingClientRect()
      return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
    })?.[0]

  const stop = () => {
    start.current = null
    setDrag(null)
  }

  const bikeProps = (slug: string) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      dragged.current = false
      if (disabled || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      start.current = { slug, x: e.pageX, y: e.pageY }
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (!start.current) return
      const [x, y] = [e.pageX - start.current.x, e.pageY - start.current.y]
      if (!dragged.current && Math.hypot(x, y) < SLACK) return
      dragged.current = true
      setDrag({ slug, x, y, over: targetAt(e.clientX, e.clientY) })
    },
    onPointerUp: () => {
      if (drag && drag.over !== undefined) onDrop(drag.slug, drag.over)
      stop()
    },
    onPointerCancel: stop,
  })

  /** Om klicket bara är slutet på ett drag. Klick från tangentbordet har detail 0. */
  const endsDrag = (e: MouseEvent) => {
    const ends = dragged.current && e.detail !== 0
    dragged.current = false
    return ends
  }

  return { drag, placeRef, bikeProps, endsDrag, cancel: stop }
}
