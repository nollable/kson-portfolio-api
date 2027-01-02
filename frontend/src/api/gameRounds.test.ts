import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installFakeDom } from '../test/fakeDom'

const sendStats = vi.hoisted(() => vi.fn())
vi.mock('./beacon', () => ({ sendStats }))

const sent = () => sendStats.mock.calls.map(([, data]) => data as { round: string; seconds: number; finished: boolean })

beforeEach(() => {
  installFakeDom()
  sendStats.mockClear()
})
afterEach(() => vi.unstubAllGlobals())

async function newLog() {
  return (await import('./gameRounds')).roundLog('k-race')
}

it('sends the start and the end of a round with the same id', async () => {
  const log = await newLog()
  log.start({ track: 'skogen', bike: 'exc' })
  log.play(20.4)
  log.play(21.3)
  log.end(true)
  expect(sent()).toMatchObject([
    { game: 'k-race', track: 'skogen', bike: 'exc', seconds: 0, finished: false },
    { game: 'k-race', track: 'skogen', bike: 'exc', seconds: 42, finished: true },
  ])
  expect(sent()[0].round).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/)
  expect(sent()[1].round).toBe(sent()[0].round)
})

it('gives up the round that is going on when a new one starts', async () => {
  const log = await newLog()
  log.start()
  log.play(5)
  log.start()
  expect(sent().map(({ seconds, finished }) => [seconds, finished])).toEqual([[0, false], [5, false], [0, false]])
  expect(sent()[2].round).not.toBe(sent()[0].round)
})

it('sends nothing when no round is going on', async () => {
  const log = await newLog()
  log.play(5)
  log.end(true)
  log.start()
  log.end(true)
  log.end(false)
  expect(sent()).toHaveLength(2)
})
