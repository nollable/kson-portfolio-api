import { afterEach, expect, it, vi } from 'vitest'
import { playMove } from './moves'

afterEach(() => vi.unstubAllGlobals())

it('a new movement stops the one that is playing, but not the movement at rest', () => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) })
  const animations = [{ id: '', cancel: vi.fn() }]
  const figure = {
    getAnimations: () => animations,
    animate: (_: Keyframe[], { id }: { id: string }) => animations.push({ id, cancel: vi.fn() }),
  } as unknown as HTMLElement
  playMove(figure, 'jump')
  playMove(figure, 'spin')
  expect(animations.map(({ cancel }) => cancel.mock.calls.length)).toEqual([0, 1, 0])
})
