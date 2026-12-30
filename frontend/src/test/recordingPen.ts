import { vi } from 'vitest'
import { Pen } from '../components/mc/room/pen'

export interface DrawnRect { x: number; y: number; width: number; height: number; color: string }

/** En penna som minns rutorna i stället för att rita dem. Stilla saker ritar då direkt med pennan. */
export function recordingPen() {
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) })
  const rects: DrawnRect[] = []
  const none = () => {}
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect(x: number, y: number, width: number, height: number) {
      rects.push({ x, y, width, height, color: ctx.fillStyle })
    },
    save: none, restore: none, beginPath: none, rect: none, clip: none, drawImage: none,
  }
  return { pen: new Pen(ctx as unknown as CanvasRenderingContext2D), rects }
}
