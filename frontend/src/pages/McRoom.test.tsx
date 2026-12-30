import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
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

const PHOTOS = ['1', '2', '3', '4'].map((id) => ({ id, imageUrl: `/${id}.jpg`, width: 4, height: 3, alt: '', altEn: '', cover: id === '2' }))
const LOG = [{ id: 'l', date: '2026-12-24', title: 'Ny kedja', titleEn: '', motorcycleSlug: 'gs', motorcycleName: 'Suzuki GS 550' }]

function respond(url: string, cards: MotorcycleCard[]) {
  if (url === '/api/motorcycles') return Response.json(cards)
  if (url.startsWith('/api/motorcycle-log')) return Response.json(LOG)
  const card = cards.find(({ slug }) => url === `/api/motorcycles/${slug}`)
  const specs = [{ label: 'Motor', labelEn: '', value: 'Fyra cylindrar', valueEn: '' }]
  return card
    ? Response.json({ ...card, description: '', descriptionEn: '', fuseBox: false, specs, images: PHOTOS, log: [] })
    : Response.json([])
}

/** Adressen, och webbläsarens bakåtknapp. */
function Address() {
  const { pathname, hash } = useLocation()
  const navigate = useNavigate()
  return <button type="button" className="address" onClick={() => void navigate(-1)}>{pathname + hash}</button>
}

const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)))

async function open(cards: MotorcycleCard[], garage?: Partial<GarageSettings>, language: Language = 'sv', address = '/mc') {
  vi.stubGlobal('fetch', async (url: string) => respond(url, cards))
  await (await import('../i18n')).default.changeLanguage(language)
  const { applySite } = await import('../site/site')
  applySite({ texts: {}, garage })
  // Rummet laddas lazy. Här är det redan hämtat, så att testet inte behöver vänta på det.
  await import('../components/mc/room/Room')
  const McPage = (await import('./McPage')).default
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { page, unmount } = await render(
    <QueryClientProvider client={client}><MemoryRouter initialEntries={[address]}><McPage /><Address /></MemoryRouter></QueryClientProvider>)
  await wait(30)
  const withClass = (name: string) => page.all().filter((element) => element.getAttribute('class')?.split(' ').includes(name))
  const hotspots = () => withClass('room-hotspot').map((link) => [link.getAttribute('aria-label'), link.getAttribute('href')])
  const list = () => withClass('room-list')[0].all().filter(({ tagName }) => tagName === 'A').map((link) => link.getAttribute('href'))
  const button = (text: string): FakeElement => page.find((element) => element.tagName === 'BUTTON' && element.textContent === text)
  const hotspot = (target: string) => withClass('room-hotspot').find((link) => link.getAttribute('data-target') === target)!
  const panel = () => withClass('room-panel')[0]
  const isOpen = () => withClass('is-open').length === 1
  const where = () => withClass('address')[0]
  return { page, unmount, withClass, hotspots, list, button, hotspot, panel, isOpen, address: where }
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
    expect(hotspots()).toEqual([
      ['sold-1, såld', '/mc#sold-1'], ['Mekbänken', '/mc#mekbanken'], ['Suzuki GS 550, 1978', '/mc#gs'],
    ])
  })

  it('is in English too', async () => {
    const { hotspots, button } = await open(sold(1), room, 'en')
    expect(hotspots()).toEqual([['sold-1, sold', '/mc#sold-1'], ['The workbench', '/mc#mekbanken']])
    expect(button('Man cave')).toBeTruthy()
  })

  it('lists every bike, also those that do not fit in the room', async () => {
    const { hotspots, list } = await open([parked, testBike('homeless'), ...sold(8)], room)
    expect(hotspots()).toHaveLength(1 + 5 + 1)
    expect(list()).toEqual(['gs', 'homeless', ...sold(8).map(({ slug }) => slug)].map((slug) => `/mc/${slug}`))
  })

  it('has a lamp you can turn off', async () => {
    const { button } = await open([parked], room)
    expect(button('Lampa').getAttribute('aria-pressed')).toBe('true')
    await click(button('Lampa'))
    expect(button('Lampa').getAttribute('aria-pressed')).toBe('false')
  })

  it('shows the name when a bike has focus', async () => {
    const { withClass, hotspot } = await open([parked], room)
    expect(withClass('room-tip')).toHaveLength(0)
    await send('focusin', hotspot('gs'))
    expect(withClass('room-tip')[0].textContent).toBe('Suzuki GS 550, 1978')
    await send('focusout', hotspot('gs'))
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

describe('the panel', () => {
  const room = { view: 'ROOM' } as const
  /** Hojen rullar först, så panelen öppnas strax innan den är framme. */
  const ROLLED = 700

  it('opens when the bike has rolled out, and shows the most important things', async () => {
    const { hotspot, panel, isOpen, address } = await open([parked], room)
    await click(hotspot('gs'))
    expect(address().textContent).toBe('/mc#gs')
    expect(isOpen()).toBe(false)
    await wait(ROLLED)
    expect(isOpen()).toBe(true)
    const { textContent } = panel()
    for (const text of ['Rullar', 'Suzuki GS 550, 1978', 'Text', 'Motor', 'Fyra cylindrar']) expect(textContent).toContain(text)
    // Visningsbilden först.
    expect(panel().all().filter(({ tagName }) => tagName === 'IMG').map((image) => image.getAttribute('src'))).toEqual(['/2.jpg', '/1.jpg', '/3.jpg'])
    expect(panel().find((link) => link.getAttribute('href') === '/mc/gs').textContent).toContain('Se hela hojen')
  })

  it.each([
    ['the close button', async (page: FakeElement) => click(page.find((e) => e.tagName === 'BUTTON' && e.textContent.includes('Stäng')))],
    ['Escape', async (page: FakeElement) => send('keydown', page, { key: 'Escape' })],
    ['the back button', async (page: FakeElement) => click(page.find((e) => e.getAttribute('class') === 'address'))],
  ])('closes with %s', async (_, close) => {
    const { page, hotspot, isOpen, address } = await open([parked], room)
    await click(hotspot('gs'))
    await wait(ROLLED)
    await close(page)
    expect(isOpen()).toBe(false)
    expect(address().textContent).toBe('/mc')
  })

  it('opens from the address, and an unknown one only shows the garage', async () => {
    const known = await open([parked], room, 'sv', '/mc#gs')
    await wait(ROLLED)
    expect(known.isOpen()).toBe(true)
    await known.unmount()
    const unknown = await open([parked], room, 'sv', '/mc#finns-inte')
    await wait(ROLLED)
    expect(unknown.isOpen()).toBe(false)
    expect(unknown.withClass('room-hotspot')).toHaveLength(2)
  })

  it('opens at once for a picture, since nothing rolls out', async () => {
    const { hotspot, panel, isOpen } = await open(sold(1), room)
    await click(hotspot('sold-1'))
    await wait(20)
    expect(isOpen()).toBe(true)
    expect(panel().textContent).toContain('Såld')
  })

  it('shows the latest from the build log for the workbench', async () => {
    const { hotspot, panel } = await open([parked], room)
    await click(hotspot('mekbanken'))
    await wait(20)
    expect(panel().textContent).toContain('Ny kedja')
    expect(panel().find((link) => link.getAttribute('href') === '/mc/gs')).toBeTruthy()
  })

  it('opens from the list, but a new tab gets the page of the bike', async () => {
    const { withClass, address } = await open([parked], room)
    const link = withClass('room-list')[0].find(({ tagName }) => tagName === 'A')
    await send('click', link, { metaKey: true })
    expect(address().textContent).toBe('/mc')
    await click(link)
    expect(address().textContent).toBe('/mc#gs')
  })
})
