import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GarageSettings, MotorcycleCard } from '../api/types'
import roomCss from '../components/mc/room/Room.css?raw'
import { testBike } from '../test/testBike'
import type { Language } from '../i18n'
import { click, type FakeElement, installFakeDom, render, send } from '../test/fakeDom'

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function open(cards: MotorcycleCard[], garage?: Partial<GarageSettings>, language: Language = 'sv') {
  vi.stubGlobal('fetch', async (url: string) => Response.json(url === '/api/motorcycles' ? cards : []))
  await (await import('../i18n')).default.changeLanguage(language)
  const { applySite } = await import('../site/site')
  applySite({ texts: {}, garage })
  // Rummet laddas lazy. Här är det redan hämtat, så att testet inte behöver vänta på det.
  await import('../components/mc/room/Room')
  const McPage = (await import('./McPage')).default
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { page } = await render(
    <QueryClientProvider client={client}><MemoryRouter><McPage /></MemoryRouter></QueryClientProvider>)
  await act(() => new Promise((done) => setTimeout(done, 30)))
  const withClass = (name: string) => page.all().filter((element) => element.getAttribute('class')?.split(' ').includes(name))
  const hotspots = () => withClass('room-hotspot').map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])
  const list = () => withClass('room-list')[0].all().filter(({ tagName }) => tagName === 'A').map((link) => link.getAttribute('href'))
  const button = (text: string): FakeElement => page.find((element) => element.tagName === 'BUTTON' && element.textContent === text)
  return { page, withClass, hotspots, list, button }
}

const parked = testBike('gs', { name: 'Suzuki GS 550', modelYear: 1978, garageSpot: 'LEFT_2' })
const sold = (count: number) => Array.from({ length: count }, (_, i) => testBike(`sold-${i + 1}`, { status: 'SOLD' }))

describe('which garage is shown', () => {
  it.each<[string, Partial<GarageSettings> | undefined, number, number]>([
    ['the classic one without settings', undefined, 0, 1],
    ['the classic one for CLASSIC', { view: 'CLASSIC' }, 0, 1],
    ['the room for ROOM', { view: 'ROOM' }, 1, 0],
  ])('%s', async (_, garage, rooms, classic) => {
    const { withClass } = await open([parked], garage)
    expect(withClass('room')).toHaveLength(rooms)
    expect(withClass('garage')).toHaveLength(classic)
  })
})

describe('the room', () => {
  const room = { view: 'ROOM' } as const

  it('has a link with a name on every bike and picture', async () => {
    const { hotspots } = await open([parked, ...sold(1)], room)
    expect(hotspots()).toEqual([['sold-1, såld', '/mc/sold-1'], ['Suzuki GS 550, 1978', '/mc/gs']])
  })

  it('is in English too', async () => {
    const { hotspots, button } = await open(sold(1), room, 'en')
    expect(hotspots()).toEqual([['sold-1, sold', '/mc/sold-1']])
    expect(button('Man cave')).toBeTruthy()
  })

  it('lists every bike, also those that do not fit in the room', async () => {
    const { hotspots, list } = await open([parked, testBike('homeless'), ...sold(8)], room)
    expect(hotspots()).toHaveLength(1 + 5)
    expect(list()).toEqual(['gs', 'homeless', ...sold(8).map(({ slug }) => slug)].map((slug) => `/mc/${slug}`))
  })

  it('has a lamp you can turn off', async () => {
    const { button } = await open([parked], room)
    expect(button('Lampa').getAttribute('aria-pressed')).toBe('true')
    await click(button('Lampa'))
    expect(button('Lampa').getAttribute('aria-pressed')).toBe('false')
  })

  it('shows the name when a bike has focus', async () => {
    const { withClass } = await open([parked], room)
    expect(withClass('room-tip')).toHaveLength(0)
    await send('focusin', withClass('room-hotspot')[0])
    expect(withClass('room-tip')[0].textContent).toBe('Suzuki GS 550, 1978')
    await send('focusout', withClass('room-hotspot')[0])
    expect(withClass('room-tip')).toHaveLength(0)
  })

  it('has four buttons for the camera, two of them only on a phone', async () => {
    const { withClass } = await open([parked], room)
    expect(withClass('room-zones')[0].all().map(({ textContent }) => textContent)).toEqual(['Vänster', 'Mekhörnan', 'Höger', 'Mancave'])
    expect(withClass('phone-only').map(({ textContent }) => textContent)).toEqual(['Vänster', 'Höger'])
  })

  it('enlarges the pixels without blurring them', () => {
    expect(roomCss).toMatch(/\.room-canvas \{[^}]*image-rendering: pixelated/)
  })
})
