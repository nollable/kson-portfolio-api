import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Translated, UptimeResponse } from '../api/types'
import en from '../i18n/locales/en.json'
import type { Feature, Features } from './features'
import { FEATURES, readFeatures } from './features'

const noop = () => {}

const summary = {
  stale: false,
  nodes: [{
    id: 'homelab-pi5', displayName: 'Pi 5', role: 'Webb', online: true, cpuPercent: 10, tempC: 50, memPercent: 30,
    diskPercent: 40, containersRunning: 5, uptime: '3 d',
  }],
}
const uptime: UptimeResponse = {
  nodes: [{ id: 'homelab-pi5', displayName: 'Pi 5', percent: 100, days: [{ day: '2026-01-01', percent: 100 }] }],
}

/** Startsidan med ramen runt (App.tsx) som HTML, med de här delarna avstängda. */
async function page(...off: Feature[]): Promise<string> {
  const { applySite } = await import('./site')
  // Julen har pynt. Med temat efter datum hade testet bara gått igenom i december.
  applySite({
    texts: {},
    theme: { mode: 'FIXED', name: 'christmas' },
    features: Object.fromEntries(off.map((name) => [name, false])) as Partial<Features>,
  })
  const Header = (await import('../components/layout/Header')).default
  const Footer = (await import('../components/layout/Footer')).default
  const Decor = (await import('../components/decor/Decor')).default
  const HomePage = (await import('../pages/HomePage')).default
  const client = new QueryClient()
  client.setQueryData(['homelab'], summary)
  client.setQueryData(['uptime'], uptime)
  const shell = (children: ReactNode) => (
    <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
  )
  return renderToStaticMarkup(shell(<><Header onTerminal={noop} /><Decor /><HomePage /><Footer /></>))
}

/** Något i HTML:en som bara finns när delen är på. */
const MARKS: Record<Feature, string[]> = {
  terminal: ['class="term-btn"'],
  robots: ['class="kbot"', 'class="konami"'],
  overclock: ['Överklocka Pi 5'],
  game: ['Spela: Skydda routern'],
  outages: ['Testa avbrott:', 'Dra ur Router'],
  deploys: ['class="deploys"'],
  uptime: ['class="uptime"'],
  visitors: ['class="digits"'],
  scene: ['class="scene '],
  decor: ['class="snow', 'class="decor-lane'],
  mc: ['href="/mc"'],
}

afterEach(() => vi.unstubAllGlobals())

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, matchMedia: () => ({ matches: false }) })
})

describe('readFeatures', () => {
  it('turns on everything that is not mentioned', () => {
    expect(readFeatures(undefined)).toEqual(Object.fromEntries(FEATURES.map((name) => [name, true])))
    expect(readFeatures({ game: false })).toMatchObject({ game: false, terminal: true })
  })

  it('has the motorcycles on for a page saved before they existed', () => {
    const before = Object.fromEntries(FEATURES.filter((name) => name !== 'mc').map((name) => [name, false]))
    expect(readFeatures(before)).toEqual({ ...before, mc: true })
  })
})

describe('the front page', () => {
  it('shows every part when nothing is turned off', async () => {
    const html = await page()
    for (const mark of Object.values(MARKS).flat()) expect(html).toContain(mark)
  })

  it.each(FEATURES)('leaves out only %s when it is turned off', async (off) => {
    const html = await page(off)
    for (const name of FEATURES) {
      for (const mark of MARKS[name]) {
        if (name === off) expect(html).not.toContain(mark)
        else expect(html).toContain(mark)
      }
    }
  })

  it('leaves no empty row of buttons under the map', async () => {
    expect(await page('outages', 'overclock', 'game')).not.toContain('map-controls')
  })
})

describe('the line about the robot', () => {
  it('is only there when the robots are on', async () => {
    const { contactLines } = await import('../components/home/contactLines')
    const { STANDARD_LISTS } = await import('./lists')
    const { lines } = STANDARD_LISTS
    expect(contactLines(lines, true)).toEqual(lines)
    expect(contactLines(lines, false).map((line) => line.sv)).toEqual(lines.map((line) => line.sv).filter((sv) => !sv.startsWith('Psst')))
    expect(contactLines(lines, false)).toHaveLength(lines.length - 1)
  })

  it('is found among other lines, also when one language is changed', async () => {
    const { contactLines } = await import('../components/home/contactLines')
    const own = { sv: 'Egen', en: 'Own' }
    const robot = { sv: 'Klicka på roboten', en: en.contact.lines.psst }
    expect(contactLines([own, robot], false)).toEqual([own])
  })
})

/** Det som inte syns i HTML:en: vad delarna får veta om vilka brytare som är på. */
describe('a part that is turned off', () => {
  afterEach(() => {
    vi.doUnmock('../hooks/useUptime')
    vi.doUnmock('../fx/konami')
    vi.doUnmock('../components/home/contactLines')
  })

  it.each([true, false])('uptime %s: decides if the history is fetched', async (on) => {
    const useUptime = vi.fn(() => ({ data: undefined }))
    vi.doMock('../hooks/useUptime', async (original) => ({ ...(await original<object>()), useUptime }))
    await page(...(on ? [] : ['uptime' as const]))
    expect(useUptime).toHaveBeenCalledWith(on)
  })

  it.each([true, false])('robots %s: decides if the konami code is listened for', async (on) => {
    const useKonami = vi.fn()
    vi.doMock('../fx/konami', async (original) => ({ ...(await original<object>()), useKonami }))
    await page(...(on ? [] : ['robots' as const]))
    expect(useKonami).toHaveBeenCalledWith(expect.any(Function), on)
  })

  it.each([true, false])('robots %s: decides if the contact card has the line about the robot', async (on) => {
    const contactLines = vi.fn((lines: Translated[], robots: boolean) => lines.slice(robots ? 0 : 1))
    vi.doMock('../components/home/contactLines', () => ({ contactLines }))
    await page(...(on ? [] : ['robots' as const]))
    expect(contactLines).toHaveBeenCalledWith(expect.any(Array), on)
  })

  it.each([true, false])('visitors %s: decides if the total is read', async (on) => {
    const methods: unknown[] = []
    vi.stubGlobal('fetch', (_: string, init?: RequestInit) => {
      methods.push(init?.method)
      return Promise.resolve(new Response('{"count":7}'))
    })
    vi.stubGlobal('sessionStorage', { getItem: () => null, setItem: noop })
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: noop })
    vi.stubGlobal('document', { documentElement: {}, querySelector: () => null, referrer: '' })
    const { applySite } = await import('./site')
    applySite({ texts: {}, features: { visitors: on } })
    const { useVisit } = await import('../hooks/useVisitors')
    const client = new QueryClient()
    const Visit = () => String(useVisit())
    renderToStaticMarkup(<QueryClientProvider client={client}><Visit /></QueryClientProvider>)
    const [query] = client.getQueryCache().getAll()
    // Andra gången är besöket redan räknat i fliken. Då återstår bara att läsa totalen, om den ska visas.
    await query.fetch()
    vi.stubGlobal('sessionStorage', { getItem: () => new Date().toLocaleDateString('sv-SE'), setItem: noop })
    await query.fetch()
    expect(methods).toEqual(on ? ['POST', 'GET'] : ['POST'])
  })
})
