import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installFakeDom, render } from '../../../test/fakeDom'
import type { useMouseDrag } from './useMouseDrag'

type Handlers = ReturnType<typeof useMouseDrag>

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
})
afterEach(() => {
  vi.unstubAllGlobals()
})

/** Trycker på 200 och släpper på to. Svarar med hur långt rummet är rullat, och om klicket efteråt stoppades. */
async function press(to: number, { enabled = true, pointerType = 'mouse', detail = 1 } = {}) {
  const hook = (await import('./useMouseDrag')).useMouseDrag
  let handlers!: Handlers
  function Room() {
    const drag = hook(enabled)
    return <div ref={() => { handlers = drag }} />
  }
  const { unmount } = await render(<Room />)
  const room = { scrollLeft: 100, setPointerCapture: vi.fn() }
  const click = { detail, preventDefault: vi.fn(), stopPropagation: vi.fn() }
  const pointer = (clientX: number) => ({ pointerId: 1, pointerType, button: 0, buttons: 1, clientX, currentTarget: room }) as never
  handlers.onPointerDown(pointer(200))
  handlers.onPointerMove(pointer(to))
  handlers.onPointerUp()
  handlers.onPointerMove(pointer(0))
  handlers.onClickCapture(click as never)
  await unmount()
  return [room.scrollLeft, click.stopPropagation.mock.calls.length === 1]
}

describe('dragging the room with the mouse', () => {
  it('follows the mouse until it is released, and does not click what is under it', async () => {
    expect(await press(150)).toEqual([150, true])
  })

  it('is still a click when the mouse barely moves', async () => {
    expect(await press(197)).toEqual([100, false])
  })

  it('leaves fingers to the browser, and stands still while a bike is out', async () => {
    expect(await press(150, { pointerType: 'touch' })).toEqual([100, false])
    expect(await press(150, { enabled: false })).toEqual([100, false])
  })

  it('never stops a click from the keyboard', async () => {
    expect(await press(150, { detail: 0 })).toEqual([150, false])
  })
})
