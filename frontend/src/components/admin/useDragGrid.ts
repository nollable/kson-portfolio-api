import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'

interface Drag {
  from: number
  to: number
  dx: number
  dy: number
}

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }

/**
 * Dra och släpp i ett rutnät, som useDragSort för listor. Fungerar med mus, finger och piltangenter.
 * Rutan man släpper på markeras, och ordningen ändras först när man släpper.
 */
export function useDragGrid(onMove: (from: number, to: number) => void, disabled: boolean) {
  const listRef = useRef<HTMLUListElement>(null)
  const start = useRef({ x: 0, y: 0, middles: [] as { x: number; y: number }[] })
  const [drag, setDrag] = useState<Drag | null>(null)

  const handleProps = (index: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (disabled || e.button !== 0 || !listRef.current) return
      // Sidans koordinater, så att det stämmer även om man scrollar under draget.
      const middles = [...listRef.current.children].map((el) => {
        const box = el.getBoundingClientRect()
        return { x: box.left + window.scrollX + box.width / 2, y: box.top + window.scrollY + box.height / 2 }
      })
      start.current = { x: e.pageX, y: e.pageY, middles }
      e.currentTarget.setPointerCapture(e.pointerId)
      setDrag({ from: index, to: index, dx: 0, dy: 0 })
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (!drag) return
      const { x, y, middles } = start.current
      const dx = e.pageX - x
      const dy = e.pageY - y
      const distance = (i: number) => Math.hypot(middles[i].x - middles[drag.from].x - dx, middles[i].y - middles[drag.from].y - dy)
      const to = middles.reduce((nearest, _, i) => (distance(i) < distance(nearest) ? i : nearest), 0)
      setDrag({ from: drag.from, to, dx, dy })
    },
    onPointerUp: () => {
      if (drag && drag.to !== drag.from) onMove(drag.from, drag.to)
      setDrag(null)
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Escape') return setDrag(null)
      const step = STEPS[e.key]
      if (!step) return
      e.preventDefault()
      const to = index + step
      if (disabled || drag || to < 0 || to >= (listRef.current?.children.length ?? 0)) return
      onMove(index, to)
    },
  })

  const tileStyle = (index: number): CSSProperties | undefined =>
    (drag?.from === index ? { transform: `translate(${drag.dx}px, ${drag.dy}px)` } : undefined)
  const tileClass = (index: number): string => {
    if (!drag) return ''
    if (index === drag.from) return ' is-dragged'
    if (index !== drag.to) return ''
    return drag.to < drag.from ? ' is-before' : ' is-after'
  }

  return { listRef, handleProps, tileStyle, tileClass }
}
