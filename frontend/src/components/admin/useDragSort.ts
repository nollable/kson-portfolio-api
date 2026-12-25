import { type CSSProperties, type KeyboardEvent, type PointerEvent, useRef, useState } from 'react'

interface Drag {
  from: number
  to: number
  /** Hur långt raden har dragits, i pixlar. */
  dy: number
  /** Radens höjd plus mellanrummet. Så långt flyttar sig raderna som ger plats. */
  size: number
}

/**
 * Dra och släpp för en lodrät lista, utan bibliotek. Fungerar med mus, finger och piltangenter.
 * Raderna flyttas bara med transform under draget. Ordningen ändras först när man släpper.
 */
export function useDragSort(onMove: (from: number, to: number) => void, disabled: boolean) {
  const listRef = useRef<HTMLUListElement>(null)
  const start = useRef({ y: 0, middles: [] as number[] })
  const [drag, setDrag] = useState<Drag | null>(null)

  const handleProps = (index: number) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (disabled || e.button !== 0 || !listRef.current) return
      const boxes = [...listRef.current.children].map((el) => el.getBoundingClientRect())
      // Sidans koordinater, så att det stämmer även om man scrollar under draget.
      start.current = { y: e.pageY, middles: boxes.map((b) => b.top + window.scrollY + b.height / 2) }
      const gap = boxes.length > 1 ? boxes[1].top - boxes[0].bottom : 0
      e.currentTarget.setPointerCapture(e.pointerId)
      setDrag({ from: index, to: index, dy: 0, size: boxes[index].height + gap })
    },
    onPointerMove: (e: PointerEvent<HTMLButtonElement>) => {
      if (!drag) return
      const { y, middles } = start.current
      const dy = e.pageY - y
      const middle = middles[drag.from] + dy
      // Antalet andra rader som ska ligga ovanför. En rad ger plats när den dragna har kommit halvvägs över den.
      const half = drag.size / 2
      const to = middles.filter((m, i) => i !== drag.from && (i < drag.from ? middle > m + half : middle > m - half)).length
      setDrag({ ...drag, dy, to })
    },
    onPointerUp: () => {
      if (drag && drag.to !== drag.from) onMove(drag.from, drag.to)
      setDrag(null)
    },
    onPointerCancel: () => setDrag(null),
    onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === 'Escape') return setDrag(null)
      const step = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0
      if (step === 0) return
      e.preventDefault()
      const to = index + step
      if (disabled || drag || to < 0 || to >= (listRef.current?.children.length ?? 0)) return
      onMove(index, to)
    },
  })

  const rowStyle = (index: number): CSSProperties | undefined => {
    if (!drag) return undefined
    if (index === drag.from) return { transform: `translateY(${drag.dy}px)` }
    if (index > drag.from && index <= drag.to) return { transform: `translateY(${-drag.size}px)` }
    if (index < drag.from && index >= drag.to) return { transform: `translateY(${drag.size}px)` }
    return undefined
  }

  return { listRef, handleProps, rowStyle, draggedIndex: drag?.from ?? null }
}
