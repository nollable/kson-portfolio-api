import { useRef } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installFakeDom, render } from '../../../../test/fakeDom'

const sendStats = vi.hoisted(() => vi.fn())
vi.mock('../../../../api/beacon', () => ({ sendStats }))

const game = {}

beforeEach(() => {
  installFakeDom()
  sendStats.mockClear()
})
afterEach(() => vi.unstubAllGlobals())

const report = (data: object, source: object = game) =>
  window.dispatchEvent(Object.assign(new Event('message'), { source, data: { game: 'k-race', ...data } }))

const sent = () => sendStats.mock.calls.map(([, { track, seconds, finished }]) => [track, seconds, finished])

async function open() {
  const { useKRaceRounds } = await import('./useKRaceRounds')
  function Console() {
    useKRaceRounds(useRef({ contentWindow: game } as unknown as HTMLIFrameElement), true)
    return null
  }
  return render(<Console />)
}

it('counts a race from the start to the finish line', async () => {
  const { unmount } = await open()
  report({ event: 'start', track: 'skogen', bike: 'exc' })
  report({ event: 'time', seconds: 1 })
  report({ event: 'time', seconds: 2 })
  report({ event: 'finish', seconds: 2.6 })
  expect(sent()).toEqual([['skogen', 0, false], ['skogen', 3, true]])
  await unmount()
  expect(sent()).toHaveLength(2)
})

it('counts a race as given up when the console is closed in the middle of it', async () => {
  const { unmount } = await open()
  report({ event: 'start', track: 'manen', bike: 'moped' })
  report({ event: 'time', seconds: 7 })
  await unmount()
  expect(sent()).toEqual([['manen', 0, false], ['manen', 7, false]])
})

it('listens to nobody but the game', async () => {
  const { unmount } = await open()
  report({ event: 'start', track: 'skogen', bike: 'exc' }, {})
  expect(sent()).toEqual([])
  await unmount()
})
