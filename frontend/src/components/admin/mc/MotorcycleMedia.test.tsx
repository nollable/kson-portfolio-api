import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminMotorcycle, LogEntry, LogImage, MotorcycleImage } from '../../../api/types'
import { answerIn, askedIn, click, type FakeElement, installFakeDom, render, send } from '../../../test/fakeDom'
import { adminBike } from './testBikes'

interface Sent {
  method: string
  /** Efter /api/admin/motorcycles/gs. */
  part: string
  body: unknown
}

/** Hojen på den låtsade servern. */
let bike: AdminMotorcycle
let sent: Sent[]
/** Svaret på nästa ändring, när den ska misslyckas. */
let refusal: Response | null
/** Vad webbläsaren gör när canvasen ska bli WebP. */
let canvasType: string

const image = (id: string, own: Partial<MotorcycleImage> = {}): MotorcycleImage =>
  ({ id, imageUrl: `/api/images/motorcycles/${id}.webp`, width: 800, height: 600, alt: '', altEn: '', cover: false, visibility: 'NORMAL', ...own })
const entry = (id: string, own: Partial<LogEntry> = {}): LogEntry => ({
  id, date: '2026-05-03', category: 'ENGINE', title: id, titleEn: '', body: '', bodyEn: '', images: [], version: 2, ...own,
})
const logged = (photo: MotorcycleImage, role: LogImage['role'], own: Partial<LogImage> = {}): LogImage =>
  ({ image: photo, role, thumbnail: false, caption: '', captionEn: '', ...own })
const problem = (status: number, detail: string, field?: string) => Response.json({ detail, field }, { status })

function answer(method: string, url: string, body: unknown): Response {
  if (url === '/api/admin/contact-messages') return Response.json([])
  if (method === 'GET') return Response.json(url.endsWith('/gs') ? bike : [bike])
  const part = url.replace('/api/admin/motorcycles/gs', '')
  sent.push({ method, part, body })
  if (refusal) return refusal
  if (method === 'DELETE') return new Response(null, { status: 204 })
  if (part === '/images' && method === 'PUT') {
    bike = { ...bike, images: (body as Partial<MotorcycleImage>[]).map((own) => ({ ...bike.images.find(({ id }) => id === own.id)!, ...own })) }
    return new Response(null, { status: 204 })
  }
  if (part === '/images') {
    const added = image(`new${sent.length}`)
    bike = { ...bike, images: [...bike.images, added] }
    return Response.json(added, { status: 201 })
  }
  if (part === '') bike = { ...bike, ...(body as Partial<AdminMotorcycle>), version: 4 }
  return Response.json(part === '' ? bike : body)
}

beforeEach(() => {
  vi.resetModules()
  const { document } = installFakeDom()
  sent = []
  refusal = null
  canvasType = 'image/webp'
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) =>
    answer(init.method ?? 'GET', url, typeof init.body === 'string' ? JSON.parse(init.body) : init.body))
  vi.stubGlobal('createImageBitmap', async () => ({ width: 4000, height: 3000, close: () => {} }))
  const createElement = document.createElement
  Object.assign(globalThis.document, {
    // Fokus provas i en riktig webbläsare.
    getElementById: () => null,
    createElement: (name: string) => (name !== 'canvas' ? createElement(name) : {
      getContext: () => ({ drawImage: () => {} }),
      toBlob: (done: (blob: Blob) => void) => done(new Blob(['pixels'], { type: canvasType })),
    }),
  })
})

afterEach(() => vi.unstubAllGlobals())

const settle = () => act(() => new Promise((done) => setTimeout(done, 80)))

async function open() {
  await (await import('../../../i18n')).default.changeLanguage('sv')
  const Edit = (await import('../../../pages/AdminMcEditPage')).default
  const AskDialog = (await import('../../layout/AskDialog')).default
  const { hasUnsavedChanges, useLeaveGuard } = await import('../../../hooks/useUnsavedChanges')
  function Layout() {
    useLeaveGuard()
    return <><Outlet /><AskDialog /></>
  }
  const router = createMemoryRouter([{ element: <Layout />, children: [
    { path: '/admin/mc', element: <p>Listan</p> },
    { path: '/admin/mc/:slug', element: <Edit /> },
  ] }], { initialEntries: ['/admin/mc/gs'] })
  // Som i main.tsx: svaren räknas som färska en stund.
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } })
  const { page } = await render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>)
  await settle()

  const part = (id: string) => page.find((element) => element.getAttribute('id') === id)
  const named = (name: string) => (element: FakeElement) =>
    element.getAttribute('aria-label') === name || (element.tagName === 'BUTTON' && element.textContent === name)
  const field = (id: string, text: string) => part(id)
    .find((element) => element.tagName === 'LABEL' && element.textContent.startsWith(text))
    .find((element) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName))
  const change = async (element: FakeElement, value: string) => {
    Object.assign(element, { value })
    await send(element.tagName === 'SELECT' ? 'change' : 'input', element)
  }
  return {
    page,
    part,
    hasUnsavedChanges,
    path: () => router.state.location.pathname,
    asked: () => askedIn(page),
    reply: async (button: string) => {
      await answerIn(page, button)
      await settle()
    },
    find: (id: string, name: string) => part(id).find(named(name)),
    press: async (id: string, name: string) => {
      await click(part(id).find(named(name)))
      await settle()
    },
    fill: (id: string, label: string, value: string) => change(field(id, label), value),
    change,
    choose: async (id: string, files: File[]) => {
      const input = part(id).find((element) => element.getAttribute('type') === 'file' || element.type === 'file')
      Object.assign(input, { files })
      await send('change', input)
      await settle()
    },
    submit: async (id: string) => {
      await send('submit', part(id).find((element) => element.tagName === 'FORM'))
      await settle()
    },
    /** Till listan, som med länken på sidan. */
    leave: async () => {
      await act(async () => { void router.navigate('/admin/mc') })
      await settle()
    },
    submitBike: async () => {
      await send('submit', page.find((element) => element.tagName === 'FORM'))
      await settle()
    },
  }
}

const jpeg = (name: string) => new File(['original with GPS'], name, { type: 'image/jpeg' })
const fileIn = ({ body }: Sent) => (body as FormData).get('file') as File

describe('the gallery', () => {
  beforeEach(() => {
    bike = adminBike('gs', { images: [image('a', { alt: 'Från sidan', cover: true }), image('b')] })
  })

  it('uploads several photos at once, all of them as WebP', async () => {
    const { choose, part } = await open()
    await choose('gallery', [jpeg('1.jpg'), jpeg('2.jpg')])
    expect(sent.map(({ method, part }) => method + part)).toEqual(['POST/images', 'POST/images'])
    for (const request of sent) {
      expect(fileIn(request).type).toBe('image/webp')
      expect(await fileIn(request).text()).toBe('pixels')
    }
    expect(part('gallery').textContent).toContain('2 foton är uppladdade')
  })

  it('never sends the original when the browser cannot make WebP, and says so', async () => {
    canvasType = 'image/png'
    const { choose, part } = await open()
    await choose('gallery', [jpeg('1.jpg')])
    expect(sent).toEqual([])
    expect(part('gallery').textContent).toContain('1.jpg: Den här webbläsaren kan inte skapa WebP')
  })

  it('names the photo that failed', async () => {
    refusal = problem(400, 'Too big', 'file')
    const { choose, part } = await open()
    await choose('gallery', [jpeg('1.jpg')])
    expect(part('gallery').textContent).toContain('1.jpg: Too big')
  })

  it('sorts with the arrow keys and sends every photo in the new order', async () => {
    const { find } = await open()
    const handle = find('gallery', 'Flytta bild 1')
    // Listan i den låtsade sidan har inga children.
    Object.assign(handle.closest('ul')!, { children: [1, 2] })
    await send('keydown', handle, { key: 'ArrowRight' })
    await settle()
    expect(sent).toEqual([{ method: 'PUT', part: '/images', body: [
      { id: 'b', alt: '', altEn: '', cover: false, visibility: 'NORMAL' },
      { id: 'a', alt: 'Från sidan', altEn: '', cover: true, visibility: 'NORMAL' },
    ] }])
  })

  it('moves the star, so that only one photo is the main one', async () => {
    const { press } = await open()
    await press('gallery', 'Öppna bild 2')
    await press('gallery', 'Gör till visningsbild')
    expect(sent).toMatchObject([{ body: [{ id: 'a', cover: false }, { id: 'b', cover: true }] }])
  })

  it('changes several photos at once', async () => {
    bike = adminBike('gs', { images: ['a', 'b', 'c'].map((id) => image(id)) })
    const { find, press, part } = await open()
    for (const position of [1, 3]) {
      const box = find('gallery', `Markera bild ${position}`)
      Object.assign(box, { checked: true })
      await click(box)
    }
    expect(part('gallery').textContent).toContain('2 markerade')
    await press('gallery', 'Utvald')
    expect(sent).toMatchObject([{ body: [
      { id: 'a', visibility: 'FEATURED' }, { id: 'c', visibility: 'FEATURED' }, { id: 'b', visibility: 'NORMAL' },
    ] }])
    expect(part('gallery').textContent).toContain('2 bilder flyttade till Utvalda')
    expect(part('gallery').textContent).toContain('2 av 8 rutor')
    expect(part('gallery').textContent).not.toContain('markerade')
  })

  it('does not count the main photo as a tile, and says what happens when none is chosen', async () => {
    bike = adminBike('gs', { images: [image('a', { cover: true, visibility: 'FEATURED' }), image('b')] })
    expect((await open()).part('gallery').textContent).toContain('Du har inte valt några.')
  })

  it('takes the star from a main photo that is hidden', async () => {
    const { press } = await open()
    await press('gallery', 'Öppna bild 1')
    await press('gallery', 'Dold')
    expect(sent).toMatchObject([{ body: [{ id: 'b' }, { id: 'a', cover: false, visibility: 'HIDDEN' }] }])
  })

  it('saves the description in both languages and warns until then', async () => {
    const { part, change, press, submit, hasUnsavedChanges } = await open()
    await press('gallery', 'Öppna bild 1')
    await change(part('gallery').find((element) => element.getAttribute('lang') === 'en'), 'From the side')
    expect(hasUnsavedChanges()).toBe(true)
    await submit('gallery')
    expect(sent).toMatchObject([{ body: [{ id: 'a', alt: 'Från sidan', altEn: 'From the side' }, { id: 'b' }] }])
    expect(hasUnsavedChanges()).toBe(false)
  })

  it('keeps the written description when saving fails', async () => {
    refusal = problem(500, 'Down')
    const { part, change, press, submit, hasUnsavedChanges } = await open()
    await press('gallery', 'Öppna bild 1')
    await change(part('gallery').find((element) => element.getAttribute('lang') === 'en'), 'From the side')
    await submit('gallery')
    expect(part('gallery').textContent).toContain('Kunde inte spara galleriet: Down')
    expect(hasUnsavedChanges()).toBe(true)
  })

  it('asks before a description that is not saved is closed', async () => {
    const { part, change, press, asked } = await open()
    await press('gallery', 'Öppna bild 1')
    await change(part('gallery').find((element) => element.getAttribute('lang') === 'en'), 'From the side')
    await press('gallery', 'Stäng')
    expect(asked()).not.toBeNull()
  })

  it('asks before a photo is deleted', async () => {
    const { press, asked, reply } = await open()
    await press('gallery', 'Öppna bild 2')
    await press('gallery', 'Ta bort bild 2')
    expect(asked()).toBe('Ta bort bilden? Det går inte att ångra.')
    expect(sent).toEqual([])
    await reply('Ja, ta bort')
    expect(sent).toMatchObject([{ method: 'DELETE', part: '/images/b' }])
  })

  it('says when the photo is used in the log', async () => {
    bike.log = [entry('1', { images: [logged(bike.images[1], 'NORMAL')] })]
    const { press, asked, reply } = await open()
    await press('gallery', 'Öppna bild 2')
    await press('gallery', 'Ta bort bild 2')
    expect(asked()).toContain('används i 1 logginlägg')
    await reply('Avbryt')
    expect(sent).toEqual([])
  })
})

describe('the sprite', () => {
  const lamp = { x: 82, y: 16, w: 3, h: 6 }
  const png = (width: number, height: number) => {
    const bytes = new Uint8Array(33)
    bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    new DataView(bytes.buffer).setUint32(16, width)
    new DataView(bytes.buffer).setUint32(20, height)
    return new File([bytes], 'gs.png', { type: 'image/png' })
  }

  beforeEach(() => {
    bike = adminBike('gs', { sprite: { imageUrl: '/sprites/mc/gs.png', lamp, wheels: null } })
  })

  it('uploads the PNG unchanged, with the lamp where it was', async () => {
    const { choose } = await open()
    const file = png(120, 64)
    await choose('sprite', [file])
    expect(sent).toMatchObject([{ method: 'PUT', part: '/sprite' }])
    expect(await fileIn(sent[0]).arrayBuffer()).toEqual(await file.arrayBuffer())
    const form = sent[0].body as FormData
    expect(['lampX', 'lampY', 'lampW', 'lampH'].map((name) => form.get(name))).toEqual(['82', '16', '3', '6'])
  })

  it('mentions 120x64 when the size or format is wrong, and sends nothing', async () => {
    const { choose, part } = await open()
    await choose('sprite', [png(240, 128)])
    expect(part('sprite').textContent).toContain('måste vara exakt 120x64 pixlar. Den här är 240x128.')
    await choose('sprite', [jpeg('gs.jpg')])
    expect(part('sprite').textContent).toContain('PNG på exakt 120x64')
    expect(sent).toEqual([])
  })

  it('places the lamp by drawing a box on the enlarged picture', async () => {
    const { part, press, hasUnsavedChanges } = await open()
    const stage = part('sprite').find((element) => (element.getAttribute('class') ?? '').includes('can-place'))
    // Sex skärmpixlar per bildpixel. Bilden börjar 10 bildpixlar ner på platsen.
    Object.assign(stage, { getBoundingClientRect: () => ({ left: 0, top: 0, width: 720, height: 444 }), setPointerCapture: () => {} })
    const at = (x: number, y: number) => ({ pointerId: 1, currentTarget: stage, clientX: x * 6 + 3, clientY: (y + 10) * 6 + 3 })
    await send('pointerdown', stage, at(20, 30))
    await send('pointermove', stage, at(23, 34))
    await send('pointerup', stage, at(23, 34))
    expect(hasUnsavedChanges()).toBe(true)
    await press('sprite', 'Spara strålkastaren')
    await send('submit', part('sprite').find((element) => element.tagName === 'FORM'))
    await settle()
    expect(sent[0]).toEqual({ method: 'PUT', part: '/sprite/lamp', body: { x: 20, y: 30, w: 4, h: 5 } })
  })

  it('places the lamp with the fields, but never outside the picture', async () => {
    const { fill, submit, part } = await open()
    await fill('sprite', 'Vänster', '119')
    await submit('sprite')
    expect(sent).toEqual([])
    expect(part('sprite').textContent).toContain('Rutan måste ligga inom 120x64')
    await fill('sprite', 'Vänster', '90')
    await submit('sprite')
    expect(sent).toEqual([{ method: 'PUT', part: '/sprite/lamp', body: { ...lamp, x: 90 } }])
  })

  it('can be without a lamp', async () => {
    const { press, submit } = await open()
    await press('sprite', 'Ingen strålkastare')
    await submit('sprite')
    expect(sent).toEqual([{ method: 'PUT', part: '/sprite/lamp', body: null }])
  })

  it('shows the motorcycle with the garage lamp off', async () => {
    const { press, part } = await open()
    const beams = () => part('sprite').all().filter((element) => element.tagName === 'PATH').length
    expect(beams()).toBe(0)
    await press('sprite', 'Släck lampan')
    expect(beams()).toBe(2)
    await press('sprite', 'Tänd lampan')
    expect(beams()).toBe(0)
  })

  it('adds wheels, moves one on the enlarged picture and saves them', async () => {
    const { part, press, submit, hasUnsavedChanges } = await open()
    await press('sprite', 'Hjulen')
    await press('sprite', 'Sätt dit hjul')
    const stage = part('sprite').find((element) => (element.getAttribute('class') ?? '').includes('can-place'))
    Object.assign(stage, { getBoundingClientRect: () => ({ left: 0, top: 0, width: 720, height: 444 }), setPointerCapture: () => {} })
    const at = (x: number, y: number) => ({ pointerId: 1, currentTarget: stage, clientX: x * 6 + 3, clientY: (y + 10) * 6 + 3 })
    await send('pointerdown', stage, at(22, 50))
    await send('pointermove', stage, at(25, 49))
    await send('pointerup', stage, at(25, 49))
    expect(hasUnsavedChanges()).toBe(true)
    await submit('sprite')
    expect(sent).toEqual([{ method: 'PUT', part: '/sprite/wheels', body: { rearX: 25, rearY: 49, frontX: 90, frontY: 50, radius: 9 } }])
  })

  it('keeps wheels that are not saved when the lamp is', async () => {
    const { fill, press, submit, part } = await open()
    await press('sprite', 'Hjulen')
    await press('sprite', 'Sätt dit hjul')
    await press('sprite', 'Strålkastaren')
    await fill('sprite', 'Vänster', '90')
    await submit('sprite')
    await press('sprite', 'Hjulen')
    expect(part('sprite').textContent).toContain('Radie')
  })

  it('never saves wheels outside the picture', async () => {
    bike.sprite!.wheels = { rearX: 25, rearY: 48, frontX: 94, frontY: 48, radius: 13 }
    const { fill, press, submit, part } = await open()
    await press('sprite', 'Hjulen')
    await fill('sprite', 'Radie', '30')
    await submit('sprite')
    expect(sent).toEqual([])
    expect(part('sprite').textContent).toContain('Hela hjulen måste ligga inom 120x64')
  })

  it('can be without wheels', async () => {
    bike.sprite!.wheels = { rearX: 25, rearY: 48, frontX: 94, frontY: 48, radius: 13 }
    const { press, submit } = await open()
    await press('sprite', 'Hjulen')
    await press('sprite', 'Inga hjul')
    await submit('sprite')
    expect(sent).toEqual([{ method: 'PUT', part: '/sprite/wheels', body: null }])
  })

  it('has no lamp to place on the stand-in bike', async () => {
    bike.sprite = null
    const { part } = await open()
    expect(part('sprite').textContent).toContain('Det här är reservhojen')
    expect(part('sprite').all().some((element) => element.tagName === 'FORM')).toBe(false)
  })

  it('asks before the sprite is removed', async () => {
    const { press, reply } = await open()
    await press('sprite', 'Ta bort pixelbild')
    expect(sent).toEqual([])
    await reply('Ja, ta bort')
    expect(sent).toMatchObject([{ method: 'DELETE', part: '/sprite' }])
  })
})

describe('the log', () => {
  beforeEach(() => {
    const images = [image('a'), image('b'), image('c')]
    bike = adminBike('gs', { images, log: [entry('Kolvar', { images: [logged(images[0], 'BEFORE')] }), entry('Lack')] })
  })
  const checkbox = (part: FakeElement, i: number) => part.all().filter((element) => element.type === 'checkbox')[i]
  const toggle = async (box: FakeElement, checked: boolean) => {
    Object.assign(box, { checked })
    await click(box)
  }

  it('creates an entry with photos from the gallery and a role for each', async () => {
    const { press, fill, part, find, change, submit } = await open()
    await press('log', '+ Nytt inlägg')
    await fill('log', 'Datum', '2026-06-01')
    await fill('log', 'Kategori', 'PAINT')
    await fill('log', 'Rubrik', ' Ny lack ')
    await fill('log', 'Text', 'Brun.')
    await toggle(checkbox(part('log'), 1), true)
    await toggle(checkbox(part('log'), 2), true)
    // Platsen i inlägget, inte i galleriet.
    await change(find('log', 'Bild 1 visas som'), 'BEFORE')
    await change(find('log', 'Bild 2 visas som'), 'AFTER')
    await press('log', 'Bild 2 som miniatyr')
    await change(part('log').find((element) => element.getAttribute('lang') === 'sv'), ' Före lacken ')
    await submit('log')
    expect(sent).toEqual([{ method: 'POST', part: '/log', body: {
      date: '2026-06-01', category: 'PAINT', title: 'Ny lack', titleEn: '', body: 'Brun.', bodyEn: '',
      images: [
        { imageId: 'b', role: 'BEFORE', thumbnail: true, caption: 'Före lacken', captionEn: '' },
        { imageId: 'c', role: 'AFTER', thumbnail: false, caption: '', captionEn: '' },
      ],
    } }])
    expect(part('log').textContent).toContain('Inlägget är sparat')
    expect(part('log').all().some((element) => element.tagName === 'FORM')).toBe(false)
  })

  it('uploads photos directly in the entry', async () => {
    const { press, choose, fill, submit, part } = await open()
    await press('log', '+ Nytt inlägg')
    await choose('log', [jpeg('1.jpg'), jpeg('2.jpg')])
    expect(sent.map(({ part }) => part)).toEqual(['/images', '/images'])
    expect(fileIn(sent[0]).type).toBe('image/webp')
    expect(part('log').textContent).toContain('2 foton är uppladdade')
    await fill('log', 'Rubrik', 'Kedja')
    await submit('log')
    expect(sent[2]).toMatchObject({ part: '/log', body: { images: [
      { imageId: 'new1', role: 'NORMAL', thumbnail: true }, { imageId: 'new2', role: 'NORMAL', thumbnail: true },
    ] } })
  })

  it('has at most four thumbnails, and the first four by default', async () => {
    bike = { ...bike, images: ['a', 'b', 'c', 'd', 'e'].map((id) => image(id)) }
    const { press, part, find } = await open()
    await press('log', '+ Nytt inlägg')
    for (let i = 0; i < 5; i++) await toggle(checkbox(part('log'), i), true)
    const pressed = () => [1, 2, 3, 4, 5].map((i) => find('log', `Bild ${i} som miniatyr`).getAttribute('aria-pressed'))
    expect(pressed()).toEqual(['true', 'true', 'true', 'true', 'false'])
    expect(find('log', 'Bild 5 som miniatyr').hasAttribute('disabled')).toBe(true)
    await press('log', 'Bild 1 som miniatyr')
    await press('log', 'Bild 5 som miniatyr')
    expect(pressed()).toEqual(['false', 'true', 'true', 'true', 'true'])
  })

  it('takes a photo out of the entry but not out of the gallery', async () => {
    const { press, submit } = await open()
    await press('log', 'Redigera Kolvar')
    await press('log', 'Ta bort bild 1 ur inlägget')
    await submit('log')
    expect(sent).toMatchObject([{ method: 'PUT', part: '/log/Kolvar', body: { images: [] } }])
  })

  it('corrects the date in the list and leaves the rest of the entry alone', async () => {
    const { press, find, change, submit, part } = await open()
    await press('log', 'Ändra datum för Kolvar, nu 3 maj 2026')
    await change(find('log', 'Datum'), '2024-08-15')
    await submit('log')
    expect(sent).toEqual([{ method: 'PUT', part: '/log/Kolvar', body: {
      date: '2024-08-15', category: 'ENGINE', title: 'Kolvar', titleEn: '', body: '', bodyEn: '', version: 2,
      images: [{ imageId: 'a', role: 'BEFORE', thumbnail: false, caption: '', captionEn: '' }],
    } }])
    expect(part('log').textContent).toContain('Datumet är ändrat')
  })

  it('changes an entry with the version that was read', async () => {
    const { press, fill, submit } = await open()
    await press('log', 'Redigera Kolvar')
    await fill('log', 'Rubrik', 'Nya kolvar')
    await submit('log')
    expect(sent).toMatchObject([{ method: 'PUT', part: '/log/Kolvar',
      body: { title: 'Nya kolvar', version: 2, images: [{ imageId: 'a', role: 'BEFORE' }] } }])
  })

  it('keeps what is written when the entry is changed somewhere else, until it is reloaded', async () => {
    const { press, fill, submit, part } = await open()
    await press('log', 'Redigera Kolvar')
    await fill('log', 'Rubrik', 'Min rubrik')
    refusal = problem(409, 'Version conflict')
    bike = { ...bike, log: [entry('Kolvar', { title: 'Annan rubrik', version: 7 })] }
    await submit('log')
    expect(part('log').textContent).toContain('Inlägget har ändrats någon annanstans')
    await press('log', 'Ladda om (dina ändringar försvinner)')
    refusal = null
    await submit('log')
    expect(sent[1]).toMatchObject({ body: { title: 'Annan rubrik', version: 7 } })
  })

  it('shows an error from the server at its field', async () => {
    refusal = problem(400, 'Title is required', 'title')
    const { press, submit, part } = await open()
    await press('log', '+ Nytt inlägg')
    await submit('log')
    const label = part('log').find((element) => element.tagName === 'LABEL' && element.textContent.startsWith('Rubrik'))
    expect(label.textContent).toContain('Title is required')
  })

  it('asks before an entry is deleted', async () => {
    const { press, reply, asked } = await open()
    await press('log', 'Ta bort Lack')
    expect(asked()).toContain('Ta bort "Lack"?')
    await reply('Ja, ta bort')
    expect(sent).toMatchObject([{ method: 'DELETE', part: '/log/Lack' }])
  })

  it('asks before a started entry is closed or replaced by another', async () => {
    const { press, fill, asked, reply, part } = await open()
    await press('log', '+ Nytt inlägg')
    await fill('log', 'Rubrik', 'Påbörjat')
    await press('log', 'Redigera Lack')
    expect(asked()).toContain('Vill du stänga ändå?')
    await reply('Fortsätt skriva')
    expect(part('log').find((element) => element.tagName === 'FORM').getAttribute('aria-label')).toBe('Nytt inlägg')
  })

  it('warns about a started entry even when the motorcycle itself is saved', async () => {
    const { press, fill, submitBike, leave, asked, reply, path, page, hasUnsavedChanges } = await open()
    await press('log', '+ Nytt inlägg')
    expect(hasUnsavedChanges()).toBe(false)
    await fill('log', 'Rubrik', 'Påbörjat')
    expect(hasUnsavedChanges()).toBe(true)

    await submitBike()
    expect(sent).toMatchObject([{ method: 'PUT', part: '', body: { version: 3 } }])
    // Man stannar på sidan, och inlägget är fortfarande inte sparat.
    expect(path()).toBe('/admin/mc/gs')
    expect(page.textContent).toContain('Ändringarna är sparade')
    expect(hasUnsavedChanges()).toBe(true)
    // Hojen går att spara en gång till utan att få 409.
    await submitBike()
    expect(sent[1]).toMatchObject({ body: { version: 4 } })
    await leave()
    expect(asked()).toContain('Vill du lämna sidan ändå?')
    await reply('Stanna kvar')
    expect(path()).toBe('/admin/mc/gs')
    await leave()
    await reply('Lämna sidan')
    expect(path()).toBe('/admin/mc')
    expect(page.textContent).toContain('Listan')
  })
})
