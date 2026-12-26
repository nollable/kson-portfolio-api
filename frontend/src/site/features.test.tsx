import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { UptimeResponse } from '../api/types'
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

/** Startsidans delar som HTML, med de här delarna avstängda. */
async function page(...off: Feature[]): Promise<string> {
  const { applySite } = await import('./site')
  applySite({ texts: {}, features: Object.fromEntries(off.map((name) => [name, false])) as Partial<Features> })
  const Header = (await import('../components/layout/Header')).default
  const Footer = (await import('../components/layout/Footer')).default
  const HomePage = (await import('../pages/HomePage')).default
  const client = new QueryClient()
  client.setQueryData(['homelab'], summary)
  client.setQueryData(['uptime'], uptime)
  const shell = (children: ReactNode) => (
    <QueryClientProvider client={client}><MemoryRouter>{children}</MemoryRouter></QueryClientProvider>
  )
  return renderToStaticMarkup(shell(<><Header onTerminal={noop} /><HomePage /><Footer /></>))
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
}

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
    expect(contactLines(true)).toContain('psst')
    expect(contactLines(false)).toEqual(['hello', 'nerd', 'build', 'before', 'reach'])
  })
})
