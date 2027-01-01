import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LogEntry, LogImage, MotorcycleDetail, MotorcycleImage } from '../api/types'
import { click, FakeElement, installFakeDom, render, send } from '../test/fakeDom'

const image = (id: string, more: Partial<MotorcycleImage> = {}): MotorcycleImage =>
  ({ id, imageUrl: `/img/${id}.webp`, width: 800, height: 600, alt: `alt ${id}`, altEn: `alt ${id} en`, cover: false, visibility: 'NORMAL', ...more })

const entry = (id: string, more: Partial<LogEntry> = {}): LogEntry => ({
  id, date: '2026-05-03', category: 'ENGINE', title: `rubrik ${id}`, titleEn: `title ${id}`,
  body: `text ${id}`, bodyEn: `body ${id}`, images: [], version: 0, ...more,
})

const logged = (photo: MotorcycleImage, role: LogImage['role'], more: Partial<LogImage> = {}): LogImage =>
  ({ image: photo, role, thumbnail: false, caption: '', captionEn: '', ...more })

const BIKE: MotorcycleDetail = {
  slug: 'gs', name: 'Suzuki GS 550', modelYear: 1978, summary: 'kort', summaryEn: 'short', status: 'IN_PROGRESS',
  acquiredYear: null, soldYear: null, garageSpot: null, engineSound: 'NONE', engineRecording: null, fallbackShape: 'NAKED',
  sprite: { imageUrl: '/sprites/mc/gs.png', lamp: { x: 82, y: 16, w: 3, h: 6 }, wheels: null },
  description: 'lång', descriptionEn: 'long', fuseBox: false,
  specs: [{ label: 'Motor', labelEn: 'Engine', value: 'fyra', valueEn: 'four' }], images: [], log: [],
}

let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
})
afterEach(async () => {
  await unmount()
  vi.unstubAllGlobals()
})

async function open(response: Response, language = 'sv', address = '/mc/gs'): Promise<FakeElement> {
  vi.stubGlobal('fetch', async () => response)
  const i18n = (await import('../i18n')).default
  await i18n.changeLanguage(language)
  const McBikePage = (await import('./McBikePage')).default
  const router = createMemoryRouter([{ path: '/mc/:slug', element: <McBikePage /> }], { initialEntries: [address] })
  const view = await render(
    <QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>,
  )
  unmount = view.unmount
  await vi.waitFor(() => view.page.find((element) => element.tagName === 'H1'))
  return view.page
}

const show = (more: Partial<MotorcycleDetail>, language?: string) => open(Response.json({ ...BIKE, ...more }), language)

/** Fäller ut inläggen i loggen. */
async function unfold(page: FakeElement) {
  for (const toggle of byClass(page, 'bike-log-toggle')) await click(toggle)
  return page
}

const byClass = (page: FakeElement, name: string) =>
  page.all().filter((element) => element.getAttribute('class')?.split(' ').includes(name))
const images = (element: FakeElement) => element.all().filter((e) => e.tagName === 'IMG').map((e) => e.getAttribute('src'))
const button = (page: FakeElement, text: string) =>
  page.find((e) => e.tagName === 'BUTTON' && (e.getAttribute('aria-label') ?? e.textContent).includes(text))

it.each(['sv', 'en'])('every text from admin is shown (%s)', async (language) => {
  const { applySite } = await import('../site/site')
  const { TEXT_GROUPS } = await import('../components/admin/site/siteForm')
  applySite({ texts: Object.fromEntries(TEXT_GROUPS.bike.map((key) => [key, { sv: `[sv ${key}]`, en: `[en ${key}]` }])) })
  const page = await show({ fuseBox: true, images: [image('a', { cover: true }), image('b')], log: [entry('1')] }, language)
  for (const key of TEXT_GROUPS.bike) expect(page.textContent).toContain(`[${language} ${key}]`)
})

describe('the cover image', () => {
  it('is the chosen one', async () => {
    const page = await show({ images: [image('a'), image('b', { cover: true })] })
    expect(images(byClass(page, 'bike-cover')[0])).toEqual(['/img/b.webp'])
  })

  it('is the first in the gallery when none is chosen', async () => {
    const page = await show({ images: [image('a'), image('b')] })
    expect(images(byClass(page, 'bike-cover')[0])).toEqual(['/img/a.webp'])
  })

  it('is the pixel drawing when there are no images', async () => {
    const page = await show({})
    expect(images(byClass(page, 'bike-cover')[0])).toEqual(['/sprites/mc/gs.png'])
  })

  it('is the spare drawing without a pixel drawing', async () => {
    const page = await show({ sprite: null, fallbackShape: 'CHOPPER' })
    expect(images(byClass(page, 'bike-cover')[0])).toEqual(['/sprites/mc/reserv-chopper.png'])
  })
})

describe('the cover image as a button', () => {
  it('opens the image, moves on to the gallery and gives the focus back', async () => {
    const page = await show({ images: [image('a'), image('b', { cover: true })] })
    const viewer = byClass(page, 'bike-viewer')[0]
    const cover = byClass(page, 'bike-cover')[0].find((e) => e.tagName === 'BUTTON')
    const focus = vi.spyOn(cover, 'focus')
    await click(cover)
    expect(viewer.open).toBe(true)
    expect(images(viewer)).toEqual(['/img/b.webp'])
    expect(viewer.textContent).toContain('Bild 1 av 2')
    await send('keydown', viewer, { key: 'ArrowRight' })
    expect(images(viewer)).toEqual(['/img/a.webp'])
    viewer.close()
    await send('close', viewer)
    expect(focus).toHaveBeenCalledOnce()
  })

  it('opens when it is the only image', async () => {
    const page = await show({ images: [image('a')] })
    await click(byClass(page, 'bike-cover')[0].find((e) => e.tagName === 'BUTTON'))
    expect(images(byClass(page, 'bike-viewer')[0])).toEqual(['/img/a.webp'])
  })

  it('is not there for the pixel drawing', async () => {
    const page = await show({})
    expect(byClass(page, 'bike-cover')[0].all().filter((e) => e.tagName === 'BUTTON')).toEqual([])
  })
})

describe('the gallery', () => {
  it('shows every image but the cover', async () => {
    const page = await show({ images: [image('a'), image('b', { cover: true }), image('c')] })
    expect(images(byClass(page, 'bike-photos')[0])).toEqual(['/img/a.webp', '/img/c.webp'])
  })

  it('is hidden when the cover is the only image', async () => {
    const page = await show({ images: [image('a')] })
    expect(byClass(page, 'bike-photos')).toEqual([])
    expect(page.textContent).not.toContain('Galleri')
  })

  it('opens an image, moves with the arrow keys and gives the focus back', async () => {
    const page = await show({ images: [image('a'), image('cover', { cover: true }), image('b')] })
    const viewer = byClass(page, 'bike-viewer')[0]
    const second = byClass(page, 'bike-photos')[0].all().filter((e) => e.tagName === 'BUTTON')[1]
    const focus = vi.spyOn(second, 'focus')
    await click(second)
    expect(viewer.open).toBe(true)
    expect(images(viewer)).toEqual(['/img/b.webp'])
    await send('keydown', viewer, { key: 'ArrowLeft' })
    expect(images(viewer)).toEqual(['/img/a.webp'])
    await send('keydown', viewer, { key: 'ArrowRight' })
    expect(images(viewer)).toEqual(['/img/b.webp'])
    // Efter den sista kommer den första, som är visningsbilden.
    await send('keydown', viewer, { key: 'ArrowRight' })
    expect(images(viewer)).toEqual(['/img/cover.webp'])
    // Webbläsaren stänger rutan vid Escape och skickar close.
    viewer.close()
    await send('close', viewer)
    expect(images(viewer)).toEqual([])
    expect(focus).toHaveBeenCalledOnce()
  })
})

describe('a gallery with many images', () => {
  const many = (count: number, more: (i: number) => Partial<MotorcycleImage> = () => ({})) =>
    Array.from({ length: count }, (_, i) => image(String(i), { cover: i === 0, ...more(i) }))
  const grid = (page: FakeElement) => byClass(page, 'bike-photos')[0]
  const last = (page: FakeElement) => grid(page).all().filter((e) => e.tagName === 'BUTTON').at(-1)!
  const allPhotos = (page: FakeElement) => byClass(page, 'bike-all')[0]

  it('shows eight, and says on the last one how many more there are', async () => {
    const page = await show({ images: many(101) })
    expect(images(grid(page))).toHaveLength(8)
    expect(last(page).textContent).toBe('+92Visa alla')
    expect(last(page).getAttribute('aria-label')).toBe('Visa alla 101 bilder')
  })

  it('has no such tile when every image fits', async () => {
    const page = await show({ images: many(9) })
    expect(images(grid(page))).toHaveLength(8)
    expect(byClass(page, 'bike-photos-more')).toEqual([])
  })

  it('shows only the featured ones when there are any', async () => {
    const page = await show({ images: many(20, (i) => ({ visibility: i === 7 || i === 12 ? 'FEATURED' : 'NORMAL' })) })
    expect(images(grid(page))).toEqual(['/img/7.webp', '/img/12.webp'])
    expect(last(page).textContent).toBe('+17Visa alla')
  })

  it('opens all of them, and filters by the parts in the build log', async () => {
    const photos = many(12)
    const page = await show({ images: photos, log: [
      entry('1', { images: [logged(photos[3], 'NORMAL'), logged(photos[4], 'NORMAL')] }),
      entry('2', { category: 'PAINT', images: [logged(photos[4], 'NORMAL')] }),
    ] })
    await click(last(page))
    const all = allPhotos(page)
    expect(all.open).toBe(true)
    expect(images(all)).toHaveLength(12)
    const filters = byClass(all, 'bike-all-filters')[0].childNodes.map((filter) => filter.textContent)
    expect(filters).toEqual(['Alla 12', 'Motor 2', 'Lack 1'])
    await click(button(all, 'Motor'))
    expect(images(all)).toEqual(['/img/3.webp', '/img/4.webp'])
    // Man bläddrar bland det som är filtrerat.
    await click(byClass(all, 'bike-photos')[0].find((e) => e.tagName === 'BUTTON'))
    const viewer = byClass(page, 'bike-viewer')[0]
    expect(viewer.open).toBe(true)
    expect(viewer.textContent).toContain('Bild 1 av 2')
  })

  it('has no filters without a build log', async () => {
    const page = await show({ images: many(12) })
    await click(last(page))
    expect(byClass(page, 'bike-all-filters')).toEqual([])
  })
})

describe('the build log', () => {
  it('is hidden when it is empty', async () => {
    expect((await show({})).textContent).not.toContain('Bygglogg')
  })

  it('keeps the order of the API, with date and category', async () => {
    const page = await show({ log: [entry('ny', { category: 'ELECTRICAL' }), entry('gammal', { date: '2025-12-24' })] })
    const items = byClass(page, 'bike-log')[0].childNodes.map((item) => item.textContent)
    expect(items[0]).toContain('3 maj 2026 · El')
    expect(items[1]).toContain('24 december 2025 · Motor')
  })

  it('is folded, with the chosen thumbnails, until it is clicked', async () => {
    const page = await show({ log: [entry('a', { images: [
      logged(image('chosen'), 'NORMAL', { thumbnail: true }), logged(image('extra'), 'NORMAL', { caption: 'Så såg det ut' }),
    ] })] })
    const [log] = byClass(page, 'bike-log')
    expect(images(log)).toEqual(['/img/chosen.webp'])
    expect(log.textContent).toContain('2 bilder')
    expect(log.textContent).not.toContain('text a')
    const [toggle] = byClass(page, 'bike-log-toggle')
    expect(toggle.getAttribute('aria-expanded')).toBe('false')

    await click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(images(log)).toEqual(['/img/chosen.webp', '/img/extra.webp'])
    expect(log.textContent).toContain('text a')
    expect(log.textContent).toContain('Så såg det ut')
  })

  it('has nothing to unfold without text and photos', async () => {
    const page = await show({ log: [entry('a', { body: '', bodyEn: '' })] })
    expect(byClass(page, 'bike-log-toggle')).toEqual([])
    expect(page.textContent).toContain('rubrik a')
  })

  it('unfolds the entry in the address', async () => {
    const page = await open(Response.json({ ...BIKE, log: [entry('a'), entry('b')] }), 'sv', '/mc/gs#log-b')
    expect(byClass(page, 'bike-log-toggle').map((toggle) => toggle.getAttribute('aria-expanded'))).toEqual(['false', 'true'])
  })

  it('shows the text of a photo below it in the viewer', async () => {
    const page = await show({ log: [entry('a', { images: [logged(image('x'), 'NORMAL', { caption: 'Nytt drev' })] })] })
    await unfold(page)
    await click(byClass(page, 'bike-log-photos')[0].find((e) => e.tagName === 'BUTTON'))
    expect(byClass(page, 'bike-viewer-caption')[0].textContent).toBe('Nytt drev')
  })

  it('writes the date in English', async () => {
    expect((await show({ log: [entry('a')] }, 'en')).textContent).toContain('3 May 2026 · Engine')
  })

  it('shows before and after next to each other with labels', async () => {
    const page = await show({ log: [entry('a', { images: [
      logged(image('after'), 'AFTER'), logged(image('plain'), 'NORMAL'), logged(image('before'), 'BEFORE'),
    ] })] })
    await unfold(page)
    const [pair] = byClass(page, 'bike-log-pair')
    expect(images(pair)).toEqual(['/img/before.webp', '/img/after.webp'])
    expect(pair.textContent).toBe('FöreEfter')
  })

  it('opens an image and moves only within the entry', async () => {
    const page = await show({
      images: [image('cover', { cover: true })],
      log: [
        entry('a', { images: [
          logged(image('after'), 'AFTER'), logged(image('before'), 'BEFORE'), logged(image('plain'), 'NORMAL'),
        ] }),
        entry('b', { images: [logged(image('other'), 'NORMAL')] }),
      ],
    })
    await unfold(page)
    const viewer = byClass(page, 'bike-viewer')[0]
    const thumb = byClass(page, 'bike-log-pair')[0].find((e) => e.tagName === 'BUTTON')
    const focus = vi.spyOn(thumb, 'focus')
    await click(thumb)
    expect(images(viewer)).toEqual(['/img/before.webp'])
    await send('keydown', viewer, { key: 'ArrowRight' })
    expect(images(viewer)).toEqual(['/img/after.webp'])
    await send('keydown', viewer, { key: 'ArrowRight' })
    expect(images(viewer)).toEqual(['/img/plain.webp'])
    viewer.close()
    await send('close', viewer)
    expect(focus).toHaveBeenCalledOnce()
  })
})

describe('the fuse box', () => {
  it('is only shown when the motorcycle has one', async () => {
    expect(byClass(await show({ fuseBox: false }), 'fuse-box')).toEqual([])
    await unmount()
    expect(byClass(await show({ fuseBox: true }), 'fuse-box')).toHaveLength(1)
  })

  it('says that the system is not finished, in both languages', async () => {
    expect((await show({ fuseBox: true })).textContent).toContain('tänkt att fungera')
    await unmount()
    expect((await show({ fuseBox: true }, 'en')).textContent).toContain('meant to work')
  })

  it('tells what happens in a live region', async () => {
    const page = await show({ fuseBox: true })
    const message = page.find((e) => e.getAttribute('role') === 'status')
    await click(button(page, 'Starta'))
    expect(message.textContent).toBe('Den går!')
    await click(button(page, 'Dra säkring, ESP32'))
    expect(message.textContent).toBe('Motorn dog.')
    expect(byClass(page, 'fuse-beam')).toEqual([])
  })
})

it.each([['sv', 'Ska renoveras'], ['en', 'To be restored']])('says that a planned one waits for its turn (%s)',
  async (language, text) => {
    const [status] = byClass(await show({ status: 'PLANNED' }, language), 'bike-status')
    expect(status.textContent).toBe(text)
    expect(status.getAttribute('class')).toContain('warn')
  })

describe('the years of a sold motorcycle', () => {
  it.each([
    [2015, 2019, 'Min 2015\u20132019'],
    [2019, 2019, 'Min 2019'],
    [null, 2019, 'Såld 2019'],
    [2015, null, 'Köpt 2015'],
  ])('%s to %s', async (acquiredYear, soldYear, text) => {
    const page = await show({ status: 'SOLD', acquiredYear, soldYear })
    expect(byClass(page, 'bike-years').map((e) => e.textContent)).toEqual([text])
  })

  it('are left out when none is known, or when it is not sold', async () => {
    expect(byClass(await show({ status: 'SOLD' }), 'bike-years')).toEqual([])
    await unmount()
    expect(byClass(await show({ acquiredYear: 2015 }), 'bike-years')).toEqual([])
  })
})

it('an unknown or hidden motorcycle is not found, with a way back', async () => {
  const page = await open(Response.json({ title: 'Not Found', status: 404 }, { status: 404 }))
  expect(page.find((e) => e.tagName === 'H1').textContent).toBe('Hojen finns inte')
  expect(page.find((e) => e.tagName === 'A').getAttribute('href')).toBe('/mc')
})

describe('in English', () => {
  const photos = [image('a', { cover: true }), image('b')]
  const alts = (page: FakeElement) => page.all().filter((e) => e.tagName === 'IMG').map((e) => e.getAttribute('alt'))

  it('shows the English texts', async () => {
    const page = await show({ images: photos, log: [entry('x', { images: [logged(image('c'), 'NORMAL')] })] }, 'en')
    await unfold(page)
    for (const text of ['long', 'Engine', 'four', 'title x', 'body x']) expect(page.textContent).toContain(text)
    expect(alts(page)).toEqual(['alt a en', 'alt b en', 'alt c en'])
  })

  it('shows the Swedish text everywhere the English one is missing', async () => {
    const page = await show({
      descriptionEn: '',
      specs: [{ label: 'Färg', labelEn: '', value: 'brun', valueEn: '' }],
      images: photos.map((photo) => ({ ...photo, altEn: '' })),
      log: [entry('x', { titleEn: '', bodyEn: '', images: [logged(image('c', { altEn: '' }), 'NORMAL')] })],
    }, 'en')
    await unfold(page)
    for (const text of ['lång', 'Färg', 'brun', 'rubrik x', 'text x']) expect(page.textContent).toContain(text)
    expect(alts(page)).toEqual(['alt a', 'alt b', 'alt c'])
  })

  it('shows the Swedish summary when there is no description and no English summary', async () => {
    expect((await show({ description: '', descriptionEn: '', summaryEn: '' }, 'en')).textContent).toContain('kort')
  })
})

it('every image has a size and an alt text, even without one from admin', async () => {
  const page = await show({
    fuseBox: true,
    images: [image('a', { alt: '', altEn: '' }), image('b', { alt: '', altEn: '' })],
    log: [entry('x', { images: [logged(image('c', { alt: '', altEn: '' }), 'BEFORE')] })],
  })
  await unfold(page)
  const all = page.all().filter((e) => e.tagName === 'IMG')
  expect(all).toHaveLength(4)
  for (const img of all) {
    expect(Number(img.getAttribute('width'))).toBeGreaterThan(0)
    expect(Number(img.getAttribute('height'))).toBeGreaterThan(0)
    expect(img.getAttribute('alt')).toContain('Suzuki GS 550, 1978')
  }
})
