import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { FakeElement, installFakeDom, render } from '../../../../test/fakeDom'

let intersect: (visible: boolean) => Promise<void>
/** Bildrutan som spelet väntar på. null när det står stilla. */
let next: FrameRequestCallback | null

beforeEach(() => {
  vi.resetModules()
  const { document } = installFakeDom()
  document.createElement = (name) => Object.assign(new FakeElement(name), { getContext: () => ({}) })
  next = null
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { next = callback; return 1 })
  vi.stubGlobal('cancelAnimationFrame', () => { next = null })
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      intersect = (isIntersecting) => act(async () => callback([{ isIntersecting }]))
    }
    observe() {}
    disconnect() {}
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

it('pauses while the screen is out of view, and goes on without a jump', async () => {
  const GameScreen = (await import('./GameScreen')).default
  const seconds: number[] = []
  const frame = (_: unknown, step: number) => { seconds.push(step) }
  const { unmount } = await render(<GameScreen width={10} height={10} label="" open frame={frame} />)
  expect(next).not.toBeNull()
  await intersect(false)
  expect(next).toBeNull()
  await intersect(true)
  expect(next).not.toBeNull()
  next?.(performance.now() + 60_000)
  expect(Math.max(...seconds)).toBeLessThanOrEqual(0.04)
  await unmount()
})
