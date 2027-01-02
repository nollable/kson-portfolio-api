import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { MotorcycleDetail } from './api/types'
import sv from './i18n/locales/sv.json'
import { click, FakeElement, installFakeDom, render } from './test/fakeDom'

// Mc-sidorna genom de riktiga rutterna och den riktiga ramen, utan det som bara hör till resten av sajten.
vi.mock('./components/layout/Footer', () => ({ default: () => null }))
vi.mock('./components/layout/KonamiBot', () => ({ default: () => null }))
vi.mock('./components/terminal/Terminal', () => ({ default: () => null }))
vi.mock('react-router', async (original) => {
  const real = await original<typeof import('react-router')>()
  return {
    ...real,
    ScrollRestoration: () => null,
    createBrowserRouter: (routes: Parameters<typeof real.createMemoryRouter>[0]) =>
      real.createMemoryRouter(routes, { initialEntries: [window.location.pathname] }),
  }
})

const BIKE: MotorcycleDetail = {
  slug: 'gs-550', name: 'Suzuki GS 550', modelYear: 1978, summary: 'kort', summaryEn: 'short', status: 'IN_PROGRESS',
  acquiredYear: null, soldYear: null, garageSpot: null, engineSound: 'NONE', engineRecording: null, fallbackShape: 'NAKED',
  sprite: { imageUrl: '/sprites/mc/gs-550.png', lamp: { x: 82, y: 16, w: 3, h: 6 }, wheels: null },
  description: '', descriptionEn: '', fuseBox: true, specs: [], images: [], log: [],
}

let dom: ReturnType<typeof installFakeDom>
let canonical: FakeElement
let asked: string[]
let events: { type: string; target: string }[]
let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  dom = installFakeDom()
  canonical = new FakeElement('link')
  dom.document.querySelector = ((selector: string) => (selector === 'link[rel="canonical"]' ? canonical : null)) as () => null
  asked = []
  events = []
  vi.stubGlobal('navigator', { userAgent: '' })
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url === '/api/events') {
      const { type, target } = JSON.parse(String(init?.body)) as { type: string; target: string }
      events.push({ type, target })
      return new Response(null, { status: 204 })
    }
    asked.push(url)
    if (url === '/api/motorcycles') return Response.json([BIKE])
    if (url === '/api/motorcycles/gs-550') return Response.json(BIKE)
    return url.startsWith('/api/motorcycle-log') ? Response.json([]) : new Response('{}', { status: 404 })
  })
})

afterEach(async () => {
  await unmount()
  dom.location.pathname = '/'
  vi.unstubAllGlobals()
})

const settle = () => act(() => new Promise((done) => setTimeout(done, 20)))

async function open(path: string, features: { mc?: boolean } = {}) {
  dom.location.pathname = path
  const { applySite } = await import('./site/site')
  applySite({ texts: {}, features })
  const i18n = (await import('./i18n')).default
  await i18n.changeLanguage('sv')
  // Koden till sidorna hämtas först, så att de ritas direkt.
  await Promise.all([import('./pages/McPage'), import('./pages/McBikePage')])
  const { RouterProvider } = await import('react-router')
  const { router } = await import('./router')
  const view = await render(
    <QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>)
  unmount = view.unmount
  await settle()
  const { page } = view
  return {
    page,
    router,
    language: (language: string) => act(async () => { await i18n.changeLanguage(language) }),
    button: (text: string) => page.find((e) => e.tagName === 'BUTTON' && e.textContent === text),
    headerLinks: () => page.find((e) => e.tagName === 'HEADER').all().filter((e) => e.getAttribute('href') === '/mc'),
  }
}

const tab = () => ({ title: document.title, canonical: canonical.getAttribute('href') })

describe('the title of the tab and the canonical address', () => {
  it('are the garage on /mc, also after a change of language', async () => {
    const { language } = await open('/mc')
    expect(tab()).toEqual({ title: 'Garaget · kson.nu', canonical: 'https://kson.nu/mc' })
    await language('en')
    expect(tab()).toEqual({ title: 'The garage · kson.nu', canonical: 'https://kson.nu/mc' })
  })

  it('are the motorcycle on its own page, also after a change of language', async () => {
    const { language } = await open('/mc/gs-550')
    const own = { title: 'Suzuki GS 550, 1978 · kson.nu', canonical: 'https://kson.nu/mc/gs-550' }
    expect(tab()).toEqual(own)
    await language('en')
    expect(tab()).toEqual(own)
  })

  it('follow along between the pages, and go back to the standard ones', async () => {
    const { router } = await open('/mc')
    await act(() => router.navigate('/mc/gs-550'))
    await settle()
    expect(tab()).toEqual({ title: 'Suzuki GS 550, 1978 · kson.nu', canonical: 'https://kson.nu/mc/gs-550' })
    await act(() => router.navigate('/nowhere'))
    expect(tab()).toEqual({ title: sv.meta.title, canonical: 'https://kson.nu/' })
  })
})

describe('the feature mc', () => {
  it('is in the header, marked on its pages', async () => {
    const [link] = (await open('/mc/gs-550')).headerLinks()
    expect(link.textContent).toBe('Garaget')
    expect(link.getAttribute('aria-current')).toBe('page')
  })

  it.each(['/mc', '/mc/gs-550'])('turned off: %s is not found, and nothing is fetched or counted', async (path) => {
    const { page, headerLinks } = await open(path, { mc: false })
    expect(page.find((e) => e.tagName === 'MAIN').textContent).toBe(sv.app.notFound)
    expect(headerLinks()).toEqual([])
    expect(asked.filter((url) => url.startsWith('/api/motorcycle'))).toEqual([])
    expect(events).toEqual([])
    expect(document.title).toBe(sv.meta.title)
  })
})

describe('the statistics', () => {
  it('count the garage and its lamp', async () => {
    const { button } = await open('/mc')
    expect(events).toEqual([{ type: 'pageview', target: 'page:mc' }])
    await click(button('Släck lampan'))
    expect(events.at(-1)).toEqual({ type: 'click', target: 'fun:garage-lamp' })
  })

  it('count a motorcycle and its fuse box', async () => {
    const { button } = await open('/mc/gs-550')
    expect(events).toEqual([{ type: 'pageview', target: 'page:mc:gs-550' }])
    await click(button('Starta'))
    expect(events.at(-1)).toEqual({ type: 'click', target: 'fun:fuse-box' })
  })

  it('do not count a motorcycle that does not exist', async () => {
    await open('/mc/nope')
    expect(events).toEqual([])
  })

  it('do not count anything in admin', async () => {
    dom.location.pathname = '/admin/mc'
    const { trackClick, trackPageView } = await import('./api/stats')
    trackPageView('page:mc')
    trackClick('fun:garage-lamp')
    expect(events).toEqual([])
  })

  it('have readable names in admin', async () => {
    const { clickName, pageName } = await import('./components/admin/statsView')
    expect(pageName('page:mc', String)).toBe('Garaget')
    expect(pageName('page:mc:gs-550', String)).toBe('MC: gs-550')
    expect(clickName('fun:garage-lamp', String)).toBe('Tände eller släckte garagelampan')
    expect(clickName('fun:fuse-box', String)).toBe('Provade säkringsleken')
    expect(['bike', 'engine', 'cones', 'snake', 'console', 'hojdhopp', 'music'].map((what) => clickName(`fun:garage-${what}`, String))).toEqual([
      'Rullade ut en hoj', 'Startade en motor i garaget', 'Körde KONtrollförlust', 'Spelade Luftslangen', 'Startade spelkonsolen', 'Körde Hojdhopp', 'Satte på musiken i garaget',
    ])
  })
})
