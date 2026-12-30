import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getLatestLog, getMotorcycle, getMotorcycles } from './motorcycles'

const fetched = vi.fn<(path: string) => Promise<Response>>()

beforeEach(() => {
  fetched.mockReset().mockImplementation(async () => new Response('[]'))
  vi.stubGlobal('fetch', fetched)
})
afterEach(() => vi.unstubAllGlobals())

it('uses the addresses in the contract', async () => {
  await getMotorcycles()
  await getMotorcycle('ktm-690-smc')
  await getLatestLog()
  await getLatestLog(10)
  expect(fetched.mock.calls.map(([path]) => path)).toEqual([
    '/api/motorcycles', '/api/motorcycles/ktm-690-smc', '/api/motorcycle-log?limit=3', '/api/motorcycle-log?limit=10',
  ])
})

it('fails with the status, so that a page can tell a missing motorcycle from other errors', async () => {
  fetched.mockResolvedValue(new Response('{}', { status: 404 }))
  await expect(getMotorcycle('missing')).rejects.toMatchObject({ status: 404 })
})
