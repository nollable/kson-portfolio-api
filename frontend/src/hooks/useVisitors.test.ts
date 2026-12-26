import { beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn((path: string, init?: RequestInit) =>
  Promise.resolve(new Response(JSON.stringify({ count: 7, method: init?.method, path }))))
const calls = () => fetchMock.mock.calls.map(([path, init]) => `${init?.method} ${path.split('?')[0]}`)

function storage(): Storage {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  } as unknown as Storage
}

function visit(pathname: string, search = '') {
  vi.stubGlobal('window', { location: { pathname, search } })
  return import('./useVisitors')
}

beforeEach(() => {
  vi.resetModules()
  fetchMock.mockClear()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('sessionStorage', storage())
  vi.stubGlobal('localStorage', storage())
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null, referrer: '' })
})

describe('with the counter', () => {
  it('counts the first load in the tab and then only reads the total', async () => {
    const { countOnce } = await visit('/')
    expect((await countOnce()).count).toBe(7)
    await countOnce()
    expect(calls()).toEqual(['POST /api/visitors', 'GET /api/visitors'])
  })

  it('always sends the visit from a tracked link', async () => {
    const { countOnce } = await visit('/', '?r=volvo')
    await countOnce()
    await countOnce()
    expect(calls()).toEqual(['POST /api/visitors', 'POST /api/visitors'])
  })
})

describe('without the counter', () => {
  it('still sends the visit once, but never reads the total', async () => {
    const { sendOnly } = await visit('/')
    expect(await sendOnly()).toBeNull()
    await sendOnly()
    expect(calls()).toEqual(['POST /api/visitors'])
  })

  it('sends nothing from admin', async () => {
    const { sendOnly } = await visit('/admin/site')
    await sendOnly()
    expect(calls()).toEqual([])
  })
})
