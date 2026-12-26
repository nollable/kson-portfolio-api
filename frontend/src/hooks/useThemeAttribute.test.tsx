import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Theme } from '../api/types'
import { type FakeElement, installFakeDom, render, send } from '../test/fakeDom'

let dom: ReturnType<typeof installFakeDom>
let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.setSystemTime('2027-12-12T22:59:00Z')
  dom = installFakeDom()
})

afterEach(async () => {
  await unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const shown = () => dom.document.documentElement.getAttribute('data-theme')

/** Sidan med remsan i förhandsvisningen. theme är det som är inställt, undefined när inställningen saknas och null när backend inte svarar. */
async function open(theme: Theme | null | undefined, { path = '/', search = '' } = {}) {
  const requests: string[] = []
  vi.stubGlobal('fetch', async (url: string) => {
    requests.push(url)
    if (theme === null) throw new Error('down')
    const settings = { texts: {}, theme }
    return new Response(JSON.stringify(url === '/api/site' ? settings : { settings, hasDraft: true, version: 1, updatedAt: null }))
  })
  await (await import('../site/site')).loadSite({ pathname: '/', search })
  const { useThemeAttribute } = await import('./useThemeAttribute')
  const PreviewBar = (await import('../components/layout/PreviewBar')).default
  const { MemoryRouter } = await import('react-router')
  function Page() {
    useThemeAttribute()
    return <PreviewBar />
  }
  const rendered = await render(<MemoryRouter initialEntries={[path]}><Page /></MemoryRouter>)
  unmount = rendered.unmount
  return { page: rendered.page, requests }
}

const auto: Theme = { mode: 'AUTO', name: null }
const lucia: Theme = { mode: 'FIXED', name: 'lucia' }

describe('the theme on the page', () => {
  it('follows the date and changes at midnight while the page is open', async () => {
    await open(auto)
    expect(shown()).toBe('winter')
    const { act } = await import('react')
    await act(() => vi.advanceTimersByTimeAsync(60_000))
    expect(shown()).toBe('lucia')
  })

  it('is the fixed one, and not there when it is neutral', async () => {
    await open(lucia)
    expect(shown()).toBe('lucia')
    await unmount()
    await open({ mode: 'NEUTRAL', name: null })
    expect(shown()).toBeNull()
  })

  it('follows the date when the settings have no theme', async () => {
    await open(undefined)
    expect(shown()).toBe('winter')
  })

  it('is neutral when the backend is down', async () => {
    await open(null)
    expect(shown()).toBeNull()
  })

  it('is neutral in admin', async () => {
    await open(lucia, { path: '/admin/site' })
    expect(shown()).toBeNull()
  })
})

describe('trying a theme in the preview', () => {
  const choose = async (page: FakeElement, value: string) => {
    const select = page.find((element) => element.tagName === 'SELECT')
    await send('change', select, { target: Object.assign(select, { value }) })
  }

  it('shows it without saving anything, and goes back to the setting', async () => {
    const { page, requests } = await open(lucia, { search: '?preview=1' })
    const before = [...requests]
    await choose(page, 'midsummer')
    expect(shown()).toBe('midsummer')
    await choose(page, 'neutral')
    expect(shown()).toBeNull()
    await choose(page, '')
    expect(shown()).toBe('lucia')
    expect(requests).toEqual(before)
  })

  it('is not possible on the published page', async () => {
    const { page } = await open(lucia)
    expect(page.all().filter((element) => element.tagName === 'SELECT')).toEqual([])
  })
})
