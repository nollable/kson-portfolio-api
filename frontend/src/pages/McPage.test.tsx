import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LatestLogEntry, MotorcycleCard } from '../api/types'
import garageCss from '../components/mc/garage/Garage.css?raw'
import type { Language } from '../i18n'
import { click, type FakeElement, installFakeDom, render } from '../test/fakeDom'

const bike = (slug: string, own: Partial<MotorcycleCard> = {}): MotorcycleCard => ({
  slug, name: slug, modelYear: null, summary: 'Svensk text', summaryEn: '', status: 'RIDING',
  acquiredYear: null, soldYear: null, garageSpot: null, engineSound: 'NONE', engineRecording: null, fallbackShape: 'NAKED',
  sprite: { imageUrl: `/sprites/mc/${slug}.png`, lamp: { x: 77, y: 17, w: 3, h: 4 }, wheels: null }, ...own,
})
const bikes = (count: number) => Array.from({ length: count }, (_, i) => bike(`bike-${i}`))
const entry = (id: string): LatestLogEntry => ({
  id, date: '2026-12-24', title: 'Ny kedja', titleEn: '', motorcycleSlug: 'gs-550', motorcycleName: 'Suzuki GS 550',
})

let motorcycles: () => Response | Promise<Response>
let log: LatestLogEntry[]
const asked: string[] = []

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  log = []
  asked.length = 0
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url)
    return url.startsWith('/api/motorcycle-log') ? Response.json(log) : motorcycles()
  })
})

afterEach(() => vi.unstubAllGlobals())

async function open(cards: MotorcycleCard[] | (() => Response | Promise<Response>), language: Language = 'sv') {
  motorcycles = typeof cards === 'function' ? cards : () => Response.json(cards)
  const i18n = (await import('../i18n')).default
  await i18n.changeLanguage(language)
  const McPage = (await import('./McPage')).default
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { page } = await render(
    <QueryClientProvider client={client}><MemoryRouter><McPage /></MemoryRouter></QueryClientProvider>)
  await act(() => new Promise((done) => setTimeout(done, 20)))
  const withClass = (name: string, within: FakeElement = page) =>
    within.all().filter((element) => element.getAttribute('class')?.split(' ').includes(name))
  const link = (slug: string) => page.find((element) => element.getAttribute('href') === `/mc/${slug}`)
  return {
    page,
    withClass,
    link,
    heading: () => page.find((element) => element.tagName === 'H1').textContent,
    image: (slug: string) => link(slug).find((element) => element.tagName === 'IMG').getAttribute('src'),
    light: (slug: string) => withClass('garage-light', link(slug)),
    lamp: () => page.find((element) => element.tagName === 'BUTTON'),
  }
}

describe('the heading', () => {
  it.each<[Language, number, string]>([
    ['sv', 0, 'Inga hojar, ett garage.'],
    ['sv', 1, 'En hoj, ett garage.'],
    ['sv', 5, 'Fem hojar, ett garage.'],
    ['sv', 13, '13 hojar, ett garage.'],
    ['en', 0, 'No bikes, one garage.'],
    ['en', 1, 'One bike, one garage.'],
    ['en', 5, 'Five bikes, one garage.'],
    ['en', 13, '13 bikes, one garage.'],
  ])('in %s with %i on the floor', async (language, count, text) => {
    expect((await open(bikes(count), language)).heading()).toBe(text)
  })

  it('does not count the sold ones', async () => {
    const { heading } = await open([...bikes(2), bike('sold', { status: 'SOLD' })])
    expect(heading()).toBe('Två hojar, ett garage.')
  })

  it('is the own one from admin, and is still counted in a language without one', async () => {
    const { applySite } = await import('../site/site')
    applySite({ texts: { 'mc.garage.ownHeading': { sv: 'Mitt garage', en: '' } } })
    expect((await open(bikes(2))).heading()).toBe('Mitt garage')
    expect((await open(bikes(2), 'en')).heading()).toBe('Two bikes, one garage.')
  })
})

describe('the texts from admin', () => {
  const page = async (language: Language) => {
    const { applySite } = await import('../site/site')
    const { TEXT_GROUPS } = await import('../components/admin/site/siteForm')
    applySite({ texts: Object.fromEntries(TEXT_GROUPS.garage.map((key) => [key, { sv: `[sv ${key}]`, en: `[en ${key}]` }])) })
    log = [entry('a')]
    const opened = await open(bikes(1), language)
    return { ...opened, keys: TEXT_GROUPS.garage }
  }

  it.each(['sv', 'en'] as const)('are all shown (%s)', async (language) => {
    const { page: shown, lamp, keys } = await page(language)
    const lit = shown.textContent
    await click(lamp())
    for (const key of keys) expect(lit + shown.textContent).toContain(`[${language} ${key}]`)
  })
})

describe('the floor', () => {
  it('links to each motorcycle with status, name, model year and summary', async () => {
    const { link } = await open([bike('gs-1000', { name: 'Suzuki GS 1000', modelYear: 1982, status: 'RENOVATING' })])
    const text = link('gs-1000').textContent
    for (const part of ['Renoveras', 'Suzuki GS 1000, 1982', 'Svensk text']) expect(text).toContain(part)
  })

  it.each([['sv', 'Ska renoveras'], ['en', 'To be restored']] as const)('says that a planned one waits for its turn (%s)',
    async (language, text) => {
      const { withClass, link } = await open([bike('crescent', { status: 'PLANNED' })], language)
      const [status] = withClass('garage-status', link('crescent'))
      expect(status.textContent).toBe(text)
      expect(status.getAttribute('class')).toContain('is-warn')
    })

  it('leaves out an unknown model year', async () => {
    const { link } = await open([bike('chopper', { name: 'Harley-Davidson, chopper' })])
    expect(link('chopper').find((element) => element.tagName === 'H3').textContent).toBe('Harley-Davidson, chopper')
  })

  it('shows the English summary, or the Swedish one when it is missing', async () => {
    const { link } = await open([bike('a', { summaryEn: 'English text' }), bike('b')], 'en')
    expect(link('a').textContent).toContain('English text')
    expect(link('b').textContent).toContain('Svensk text')
  })

  it('draws the lift only under the motorcycle that is on it', async () => {
    const { withClass, link } = await open([bike('up', { garageSpot: 'LIFT' }), bike('down', { garageSpot: 'LEFT_1' })])
    expect(withClass('garage-lift', link('up'))).toHaveLength(1)
    expect(withClass('garage-lift', link('down'))).toHaveLength(0)
  })

  it('shows the spare motorcycle when there is no sprite', async () => {
    const { image } = await open([bike('own'), bike('spare', { sprite: null, fallbackShape: 'CHOPPER' })])
    expect(image('own')).toBe('/sprites/mc/own.png')
    expect(image('spare')).toBe('/sprites/mc/reserv-chopper.png')
  })

  it('has the free spot last', async () => {
    const { withClass } = await open(bikes(2))
    const spots = withClass('garage-spot').map((spot) => spot.textContent.includes('Ledig plats'))
    expect(spots).toEqual([false, false, true])
  })

  it('has only the free spot when the garage is empty', async () => {
    const { withClass } = await open([])
    expect(withClass('garage-spot')).toHaveLength(1)
    expect(withClass('garage-picture')).toHaveLength(0)
  })
})

describe('the wall', () => {
  it('has the sold motorcycles, with the year when it is known', async () => {
    const { withClass, link } = await open([
      bike('known', { name: 'Night Train', modelYear: 1999, status: 'SOLD', soldYear: 2019 }),
      bike('unknown', { status: 'SOLD' }),
    ])
    expect(withClass('garage-plate').map((plate) => plate.childNodes.map((line) => line.textContent)))
      .toEqual([['Night Train, 1999', 'Såld 2019'], ['unknown', 'Såld']])
    expect(withClass('garage-picture', link('known').parentNode!)).toHaveLength(1)
  })
})

describe('the lamp', () => {
  it('lights the headlights when it goes out, and puts them out when it is lit again', async () => {
    const { lamp, light, withClass } = await open([bike('gs-550')])
    expect(lamp().textContent).toBe('Släck lampan')
    expect(light('gs-550')).toHaveLength(0)

    await click(lamp())
    expect(lamp().textContent).toBe('Tänd lampan')
    expect(withClass('is-dark')).toHaveLength(1)
    expect(light('gs-550')[0].all().map((path) => path.getAttribute('d')))
      .toEqual(['M80 27L120 19V49L80 31z', 'M77 27h3v4h-3z'])

    await click(lamp())
    expect(light('gs-550')).toHaveLength(0)
    expect(withClass('is-dark')).toHaveLength(0)
  })

  it('leaves a motorcycle without a headlight in the dark', async () => {
    const { lamp, light } = await open([
      bike('no-lamp', { sprite: { imageUrl: '/x.png', lamp: null, wheels: null } }), bike('no-sprite', { sprite: null }), bike('lamp'),
    ])
    await click(lamp())
    expect([light('no-lamp'), light('no-sprite'), light('lamp')].map(({ length }) => length)).toEqual([0, 0, 1])
  })

  it('switches at once for those who prefer reduced motion', () => {
    expect(garageCss).toMatch(/prefers-reduced-motion: reduce\) \{[^}]*animation: none !important;\s*transition: none !important;/)
  })
})

describe('from the build log', () => {
  it('shows the three latest entries, linked to their motorcycles', async () => {
    log = [entry('1'), entry('2'), entry('3')]
    const { page, withClass } = await open(bikes(1))
    expect(asked).toContain('/api/motorcycle-log?limit=3')
    expect(withClass('latest-log')[0].textContent).toContain('Ur byggloggen')
    const links = page.all().filter((element) => element.getAttribute('href')?.startsWith('/mc/gs-550#'))
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['1', '2', '3'].map((id) => `/mc/gs-550#log-${id}`))
    expect(links.map(({ textContent }) => textContent)).toEqual(Array(3).fill('24 dec. 2026Ny kedjaSuzuki GS 550'))
  })

  it('is not there without entries', async () => {
    const { page, withClass } = await open(bikes(1))
    expect(withClass('latest-log')).toHaveLength(0)
    expect(page.textContent).not.toContain('Ur byggloggen')
  })
})

describe('without motorcycles to show', () => {
  it('says that it is loading', async () => {
    const { page, heading } = await open(() => new Promise<Response>(() => {}))
    expect(heading()).toBe('Garaget')
    expect(page.textContent).toContain('Laddar garaget...')
  })

  it('says what went wrong', async () => {
    const { page, withClass } = await open(() => new Response(null, { status: 500 }))
    expect(withClass('error')[0].textContent).toContain('Kunde inte hämta hojarna')
    expect(page.textContent).not.toContain('Ledig plats')
  })
})
