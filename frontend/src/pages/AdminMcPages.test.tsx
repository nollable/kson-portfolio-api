import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AdminMotorcycle, SoundClip } from '../api/types'
import { adminBike } from '../components/admin/mc/testBikes'
import { fakeAudio } from '../test/fakeAudio'
import { click, type FakeElement, installFakeDom, render, send } from '../test/fakeDom'

interface Sent {
  method: string
  url: string
  body: Record<string, unknown> | undefined
}

/** Hojarna på den låtsade servern. */
let bikes: AdminMotorcycle[]
let sent: Sent[]
/** Ljuden i biblioteket. */
let recordings: SoundClip[]
/** Svaret på nästa ändring, när den ska misslyckas. */
let refusal: Response | null

const problem = (status: number, detail: string, field?: string) => Response.json({ detail, field }, { status })

const recording = (id: string, own: Partial<SoundClip> = {}): SoundClip => ({
  id, name: id, category: 'ENGINE', placement: null, audioUrl: `/${id}.mp3`, start: 0, startEnd: null, loopStart: 3, loopEnd: 9, volume: 1, rev: null, leave: null, credit: '', sourceUrl: '', version: 2, ...own,
})

function answerRecordings(method: string, url: string, body: Sent['body']): Response {
  if (method === 'GET') return Response.json(recordings)
  sent.push({ method, url, body })
  if (refusal) return refusal
  const id = url.split('/')[4]
  if (method === 'POST') {
    recordings = [...recordings, recording('ny')]
    return Response.json(recordings.at(-1), { status: 201 })
  }
  if (method === 'DELETE') {
    recordings = recordings.filter((other) => other.id !== id)
    return new Response(null, { status: 204 })
  }
  recordings = recordings.map((other) => (other.id === id ? { ...other, ...body, version: other.version + 1 } : other))
  return Response.json(recordings.find((other) => other.id === id))
}

function answer(method: string, url: string, body: Sent['body']): Response {
  if (url === '/api/admin/contact-messages') return Response.json([])
  if (url.endsWith('.mp3')) return new Response(new Uint8Array(4))
  if (url.startsWith('/api/admin/sounds')) return answerRecordings(method, url, body)
  const slug = url.split('/')[4]
  if (method === 'GET') {
    if (!slug) return Response.json(bikes)
    const bike = bikes.find((other) => other.slug === slug)
    return bike ? Response.json(bike) : problem(404, 'Motorcycle not found')
  }
  sent.push({ method, url, body })
  if (refusal) return refusal
  if (method === 'DELETE') bikes = bikes.filter((bike) => bike.slug !== slug)
  if (url.endsWith('spots')) {
    const spots = Object.entries(body?.spots as Record<string, string>)
    bikes = bikes.map((bike) => ({ ...bike, garageSpot: (spots.find(([, slug]) => slug === bike.slug)?.[0] ?? null) as AdminMotorcycle['garageSpot'] }))
    return new Response(null, { status: 204 })
  }
  if (method === 'DELETE' || url.endsWith('order')) return new Response(null, { status: 204 })
  const saved = { ...adminBike(String(body?.slug)), ...body, version: 4 } as AdminMotorcycle
  // En såld hoj har ingen plats, som i MotorcycleDetails.
  if (saved.status === 'SOLD') saved.garageSpot = null
  bikes = slug ? bikes.map((bike) => (bike.slug === slug ? saved : bike)) : [...bikes, saved]
  return Response.json(saved, { status: slug ? 200 : 201 })
}

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  sent = []
  recordings = []
  refusal = null
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) =>
    answer(init.method ?? 'GET', url, typeof init.body === 'string' ? JSON.parse(init.body)
      : init.body instanceof FormData ? Object.fromEntries(init.body) as Sent['body'] : undefined))
  // Fokus efter en flytt provas i en riktig webbläsare.
  Object.assign(globalThis.document, { getElementById: () => null })
})

afterEach(() => vi.unstubAllGlobals())

const settle = (ms = 30) => act(() => new Promise((done) => setTimeout(done, ms)))
/** Raden får tillbaka fokus efter 50 ms. */
const settleMove = () => settle(80)
const is = (tag: string, text: string) => (element: FakeElement) => element.tagName === tag && element.textContent.replace(/^[▶■] /, '') === text

async function open(path: string, language = 'sv') {
  await (await import('../i18n')).default.changeLanguage(language)
  const List = (await import('./AdminMcPage')).default
  const Edit = (await import('./AdminMcEditPage')).default
  const Sounds = (await import('./AdminMcSoundsPage')).default
  const { hasUnsavedChanges } = await import('../hooks/useUnsavedChanges')
  const router = createMemoryRouter([
    { path: '/admin/mc', element: <List /> },
    { path: '/admin/mc/new', element: <Edit /> },
    { path: '/admin/mc/sounds', element: <Sounds /> },
    { path: '/admin/mc/:slug', element: <Edit /> },
  ], { initialEntries: [path] })
  const client = new QueryClient()
  const { page } = await render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>)
  await settle()

  const press = async (name: string, within: FakeElement = page) => {
    await click(within.find(is('BUTTON', name)))
    await settle()
  }
  const label = (text: string) => page.all().find((element) => element.tagName === 'LABEL' && element.textContent.startsWith(text))
  const control = (text: string) => {
    const found = label(text)
    if (!found) throw new Error('No field: ' + text)
    return found.find((element) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName)) as FakeElement & { value: string }
  }
  return {
    page,
    press,
    label,
    control,
    hasUnsavedChanges,
    path: () => router.state.location.pathname,
    refetch: async () => {
      await act(() => client.invalidateQueries())
      await settle()
    },
    has: (text: string) => page.textContent.includes(text),
    row: (slug: string) => page.find((element) => element.tagName === 'LI' && element.textContent.includes(`/mc/${slug}`)),
    group: (title: string) => page.all().find((element) => element.tagName === 'SECTION' && element.childNodes[0].textContent === title),
    fill: async (text: string, value: string) => {
      const field = control(text)
      Object.assign(field, { value })
      await send(field.tagName === 'SELECT' ? 'change' : 'input', field)
    },
    submit: async () => {
      await send('submit', page.find((element) => element.tagName === 'FORM'))
      await settle()
    },
  }
}

const openMenu = (row: FakeElement) => click(row.find((element) => element.getAttribute('aria-expanded') === 'false'))

describe('the list', () => {
  beforeEach(() => {
    bikes = [
      adminBike('gs-550', { name: 'Suzuki GS 550', modelYear: 1978, status: 'IN_PROGRESS', sprite: { imageUrl: '/sprites/mc/gs.png', lamp: null, wheels: null } }),
      adminBike('chopper', { hidden: true }),
      adminBike('ktm', { status: 'SOLD', soldYear: 2019 }),
    ]
  })

  it('shows sprite, name, status and hidden, split into the garage and the sold ones', async () => {
    const { row, group } = await open('/admin/mc')
    const image = (slug: string) => row(slug).find((element) => element.tagName === 'IMG').getAttribute('src')
    expect(row('gs-550').textContent).toContain('Suzuki GS 550, 1978Pågår')
    expect(row('gs-550').textContent).not.toContain('Dold')
    expect(row('chopper').textContent).toContain('Dold')
    expect([image('gs-550'), image('chopper')]).toEqual(['/sprites/mc/gs.png', '/sprites/mc/reserv-naked.png'])
    expect(group('I garaget')?.textContent).toContain('/mc/chopper')
    expect(group('I garaget')?.textContent).not.toContain('/mc/ktm')
    expect(group('Sålda')?.textContent).toContain('Såld 2019')
  })

  it.each([['sv', 'Ska renoveras'], ['en', 'To be restored']])('shows a planned one in the garage (%s)', async (language, text) => {
    bikes = [adminBike('crescent-1260', { status: 'PLANNED' })]
    const { row } = await open('/admin/mc', language)
    const badge = row('crescent-1260').find(is('SPAN', text))
    expect(badge.getAttribute('class')).toBe('badge progress')
  })

  it('has a tab in admin', async () => {
    const { page } = await open('/admin/mc')
    expect(page.find(is('A', 'MC')).getAttribute('href')).toBe('/admin/mc')
  })

  it('saves the order of every motorcycle when one is moved with the arrow keys', async () => {
    const { row } = await open('/admin/mc')
    const handle = row('gs-550').find((element) => element.getAttribute('aria-label') === 'Flytta Suzuki GS 550, 1978')
    // Listan i den låtsade sidan har inga children.
    Object.assign(handle.closest('ul')!, { children: [1, 2] })
    await send('keydown', handle, { key: 'ArrowDown' })
    await settleMove()
    expect(sent).toEqual([{ method: 'PUT', url: '/api/admin/motorcycle-order', body: { slugs: ['chopper', 'gs-550', 'ktm'] } }])
  })

  it('marks as sold in the menu and moves it to the sold ones', async () => {
    const { press, row, group } = await open('/admin/mc')
    await openMenu(row('gs-550'))
    await press('Markera som såld', row('gs-550'))
    expect(sent).toMatchObject([{ method: 'PUT', url: '/api/admin/motorcycles/gs-550', body: { status: 'SOLD', soldYear: null, version: 3 } }])
    expect(group('Sålda')?.textContent).toContain('/mc/gs-550')
  })

  it('has a shortcut to a new log entry', async () => {
    const { row } = await open('/admin/mc')
    expect(row('gs-550').find(is('A', '+ Logg')).getAttribute('href')).toBe('/admin/mc/gs-550?tab=log')
  })

  it('asks before deleting and suggests marking as sold instead', async () => {
    const { page, press, row } = await open('/admin/mc')
    await click(row('gs-550').find((element) => element.getAttribute('aria-expanded') === 'false'))
    await press('Ta bort', row('gs-550'))
    expect(row('gs-550').textContent).toContain('Markera den som såld i stället')
    expect(sent).toEqual([])
    await press('Markera som såld', row('gs-550'))
    expect(sent).toMatchObject([{ method: 'PUT', body: { status: 'SOLD' } }])
    expect(page.textContent).toContain('/mc/gs-550')
  })

  it('deletes after a yes', async () => {
    const { press, row, has } = await open('/admin/mc')
    await click(row('ktm').find((element) => element.getAttribute('aria-expanded') === 'false'))
    await press('Ta bort', row('ktm'))
    await press('Ja, ta bort', row('ktm'))
    expect(sent).toEqual([{ method: 'DELETE', url: '/api/admin/motorcycles/ktm', body: undefined }])
    expect(has('/mc/ktm')).toBe(false)
  })

  it('says when something fails', async () => {
    refusal = problem(409, 'Changed in the meantime')
    const { press, row, has } = await open('/admin/mc')
    await openMenu(row('gs-550'))
    await press('Markera som såld', row('gs-550'))
    expect(has('Kunde inte markera som såld: Changed in the meantime')).toBe(true)
  })
})

describe('the floor', () => {
  beforeEach(() => {
    bikes = [
      adminBike('gs', { garageSpot: 'LEFT_1' }), adminBike('ktm', { garageSpot: 'LIFT' }), adminBike('chopper'),
      adminBike('bandit', { status: 'SOLD', soldYear: 2019 }),
    ]
  })
  async function openFloor() {
    const opened = await open('/admin/mc')
    const button = (name: string) => opened.page.find((element) => element.getAttribute('aria-label') === name)
    return {
      ...opened,
      button,
      tap: async (name: string) => {
        await click(button(name))
        await settleMove()
      },
      floor: () => opened.page.find((element) => element.getAttribute('class') === 'floor-plan'),
    }
  }
  const spotsSent = () => sent.map(({ url, body }) => [url, body?.spots])

  it('shows every bike on its place, and the ones without a place below', async () => {
    const { floor, button } = await openFloor()
    expect(floor().textContent).toContain('Vänster, längst ings')
    expect(floor().textContent).toContain('Lyftenktm')
    expect(floor().textContent).not.toContain('chopper')
    expect(button('chopper, utan plats')).toBeDefined()
    expect(() => button('bandit, utan plats')).toThrow()
  })

  it('lets two bikes trade places by choosing one and then the other', async () => {
    const { tap, page, button } = await openFloor()
    await tap('gs, Vänster, längst in')
    expect(sent).toEqual([])
    await tap('Byt plats med ktm: Lyften')
    expect(spotsSent()).toEqual([['/api/admin/motorcycle-spots', { LEFT_1: 'ktm', LIFT: 'gs' }]])
    expect(page.textContent).toContain('gs och ktm har bytt plats')
    expect(button('gs, Lyften')).toBeDefined()
  })

  it('puts a bike without a place on a free one', async () => {
    const { tap } = await openFloor()
    await tap('chopper, utan plats')
    await tap('Ställ chopper här: Höger, närmast')
    expect(spotsSent()).toEqual([['/api/admin/motorcycle-spots', { LEFT_1: 'gs', LIFT: 'ktm', RIGHT_3: 'chopper' }]])
  })

  it('takes a bike off the floor', async () => {
    const { tap, press, button } = await openFloor()
    await tap('ktm, Lyften')
    await press('Ta bort från golvet')
    expect(spotsSent()).toEqual([['/api/admin/motorcycle-spots', { LEFT_1: 'gs' }]])
    expect(button('ktm, utan plats')).toBeDefined()
  })

  it('forgets the chosen bike with Escape', async () => {
    const { tap, button } = await openFloor()
    await tap('gs, Vänster, längst in')
    await send('keydown', button('gs, Vänster, längst in'), { key: 'Escape' })
    await tap('ktm, Lyften')
    expect(sent).toEqual([])
    expect(button('ktm, Lyften').getAttribute('aria-pressed')).toBe('true')
  })

  it('drags a bike to another place, and the click that ends the drag does nothing', async () => {
    const { button, floor } = await openFloor()
    const places = floor().all().filter((element) => element.tagName === 'BUTTON')
    places.forEach((place, i) => Object.assign(place, {
      getBoundingClientRect: () => ({ left: i * 100, right: i * 100 + 90, top: 0, bottom: 90 }), setPointerCapture: () => {},
    }))
    const gs = button('gs, Vänster, längst in')
    const at = (x: number) => ({ pointerId: 1, currentTarget: gs, clientX: x, clientY: 20, pageX: x, pageY: 20 })
    await send('pointerdown', gs, at(10))
    await send('pointermove', gs, at(110))
    await send('pointerup', gs, at(110))
    await send('click', gs, { detail: 1 })
    await settleMove()
    expect(spotsSent()).toEqual([['/api/admin/motorcycle-spots', { LEFT_1: 'ktm', LIFT: 'gs' }]])
  })

  it('puts the bike back and says why when it cannot be saved', async () => {
    refusal = problem(400, 'The motorcycles have changed', 'spots')
    const { tap, button, has } = await openFloor()
    await tap('gs, Vänster, längst in')
    await tap('Byt plats med ktm: Lyften')
    expect(has('Kunde inte spara golvet: The motorcycles have changed')).toBe(true)
    expect(button('gs, Vänster, längst in')).toBeDefined()
  })

  it('has a free place when the bike on it is marked as sold', async () => {
    const { press, row, button } = await openFloor()
    await openMenu(row('gs'))
    await press('Markera som såld', row('gs'))
    expect(button('Ledig, Vänster, längst in')).toBeDefined()
    expect(() => button('gs, utan plats')).toThrow()
  })
})

describe('the form', () => {
  beforeEach(() => {
    bikes = [adminBike('gs-550', { name: 'Suzuki GS 550', acquiredYear: 2015 })]
  })

  it('makes the slug of the name until it is changed by hand', async () => {
    const { fill, control } = await open('/admin/mc/new')
    await fill('Namn', 'KTM 690 SMC')
    expect(control('Slug').value).toBe('ktm-690-smc')
    await fill('Slug', 'ktm')
    await fill('Namn', 'KTM 690')
    expect(control('Slug').value).toBe('ktm')
  })

  it('shows the places for gallery, sprite and log first when the motorcycle is saved', async () => {
    const { fill, submit, path, page } = await open('/admin/mc/new')
    const places = () => page.all().map((element) => element.getAttribute('id')).filter((id) => ['gallery', 'sprite', 'log'].includes(id ?? ''))
    expect(places()).toEqual([])
    await fill('Namn', 'KTM 690 SMC')
    await fill('Sammanfattning (', 'Orange')
    await submit()
    expect(sent).toMatchObject([{ method: 'POST', url: '/api/admin/motorcycles', body: { slug: 'ktm-690-smc', summary: 'Orange' } }])
    expect(path()).toBe('/admin/mc/ktm-690-smc')
    expect(places()).toEqual(['log', 'gallery', 'sprite'])
  })

  it('shows an error from the server at its field', async () => {
    refusal = problem(400, 'Year of sale must not be before the year it was acquired', 'soldYear')
    const { fill, submit, label } = await open('/admin/mc/gs-550')
    await fill('Status', 'SOLD')
    await fill('Såld år', '2010')
    await submit()
    expect(label('Såld år')?.textContent).toContain('Year of sale must not be before')
    expect(label('Köpt år')?.textContent).toBe('Köpt år×')
  })

  it('saves the status planned and the place on the lift, and leaves the engine sound alone', async () => {
    bikes = [adminBike('gs-550', { garageSpot: 'LEFT_2', engineSound: 'FOUR' })]
    const { fill, submit, control } = await open('/admin/mc/gs-550')
    await fill('Status', 'PLANNED')
    const lift = control('Står på lyften')
    Object.assign(lift, { checked: true })
    await click(lift)
    await submit()
    expect(sent).toMatchObject([{ body: { status: 'PLANNED', garageSpot: 'LIFT', engineSound: 'FOUR' } }])
  })

  it('saves the engine sound', async () => {
    const { page, submit } = await open('/admin/mc/gs-550')
    const select = page.find((element) => element.getAttribute('id') === 'engine-sound')
    Object.assign(select, { value: 'V_TWIN' })
    await send('change', select)
    await submit()
    expect(sent).toMatchObject([{ body: { engineSound: 'V_TWIN' } }])
  })

  it('plays the engine sound only when asked, and stops when it is changed', async () => {
    const audio = fakeAudio()
    bikes = [adminBike('gs-550', { engineSound: 'FOUR' })]
    const { page, press } = await open('/admin/mc/gs-550')
    expect(audio.started()).toBe(0)
    await press('Lyssna')
    expect(audio.playing()).toBe(1)
    await press('Stoppa')
    expect(audio.playing()).toBe(0)
    await press('Lyssna')
    const select = page.find((element) => element.getAttribute('id') === 'engine-sound')
    Object.assign(select, { value: 'NONE' })
    await send('change', select)
    expect(audio.playing()).toBe(0)
    expect(page.find(is('BUTTON', 'Lyssna')).hasAttribute('disabled')).toBe(true)
  })

  it('saves a recorded sound, and keeps the simple one behind it', async () => {
    recordings = [recording('Singel')]
    bikes = [adminBike('ktm', { engineSound: 'SINGLE' })]
    const { page, submit } = await open('/admin/mc/ktm')
    const select = page.find((element) => element.getAttribute('id') === 'engine-sound')
    Object.assign(select, { value: 'Singel' })
    await send('change', select)
    await submit()
    expect(sent).toMatchObject([{ body: { engineSound: 'SINGLE', engineRecordingId: 'Singel' } }])
  })

  it('keeps the recorded sound when something else is saved, even if the library cannot be loaded', async () => {
    bikes = [adminBike('ktm', { engineRecording: recording('Singel') })]
    const { fill, submit, has } = await open('/admin/mc/ktm')
    expect(has('Inspelat ljud')).toBe(true)
    await fill('Namn', 'KTM')
    await submit()
    expect(sent).toMatchObject([{ body: { engineRecordingId: 'Singel' } }])
  })

  it('goes back to the simple sound', async () => {
    recordings = [recording('Singel')]
    bikes = [adminBike('ktm', { engineRecording: recordings[0] })]
    const { page, submit } = await open('/admin/mc/ktm')
    const select = page.find((element) => element.getAttribute('id') === 'engine-sound')
    Object.assign(select, { value: 'SINGLE' })
    await send('change', select)
    await submit()
    expect(sent).toMatchObject([{ body: { engineSound: 'SINGLE', engineRecordingId: null } }])
  })

  it('has no lift for a sold one', async () => {
    const { fill, label } = await open('/admin/mc/gs-550')
    expect(label('Står på lyften')).toBeDefined()
    await fill('Status', 'SOLD')
    expect(label('Står på lyften')).toBeUndefined()
  })

  it('says that someone else is on the lift', async () => {
    refusal = problem(400, 'Another motorcycle already stands on LIFT', 'garageSpot')
    const { submit, has } = await open('/admin/mc/gs-550')
    await submit()
    expect(has('Another motorcycle already stands on LIFT')).toBe(true)
  })

  it('says that the slug is taken', async () => {
    refusal = problem(409, 'Slug already exists')
    const { fill, submit, label } = await open('/admin/mc/new')
    await fill('Namn', 'Suzuki GS 550')
    await submit()
    expect(label('Slug')?.textContent).toContain('Det finns redan en motorcykel med den slugen.')
  })

  it('has the year of sale only for a sold one, and empties it when the status is changed back', async () => {
    const { fill, submit, label, control } = await open('/admin/mc/gs-550')
    expect(label('Såld år')).toBeUndefined()
    await fill('Status', 'SOLD')
    await fill('Såld år', '2020')
    await fill('Status', 'RIDING')
    expect(label('Såld år')).toBeUndefined()
    await fill('Status', 'SOLD')
    expect(control('Såld år').value).toBe('')
    await submit()
    expect(sent).toMatchObject([{ method: 'PUT', body: { status: 'SOLD', soldYear: null, version: 3 } }])
  })

  it('warns about unsaved changes until they are saved, and stays on the page', async () => {
    const { fill, submit, hasUnsavedChanges, path, has } = await open('/admin/mc/gs-550')
    expect(hasUnsavedChanges()).toBe(false)
    await fill('Namn', 'GS')
    expect(hasUnsavedChanges()).toBe(true)
    expect(has('Du har ändringar som inte är sparade')).toBe(true)
    await submit()
    expect(hasUnsavedChanges()).toBe(false)
    expect(has('Ändringarna är sparade')).toBe(true)
    expect(path()).toBe('/admin/mc/gs-550')
  })

  it('keeps what is written when the motorcycle is changed somewhere else, until it is reloaded', async () => {
    const { fill, submit, press, refetch, control, has } = await open('/admin/mc/gs-550')
    await fill('Namn', 'Mitt namn')
    bikes = [{ ...bikes[0], name: 'Annat namn', version: 9 }]
    await refetch()
    expect(control('Namn').value).toBe('Mitt namn')

    refusal = problem(409, 'Version conflict')
    await submit()
    expect(sent).toMatchObject([{ body: { version: 3 } }])
    expect(has('Motorcykeln har ändrats någon annanstans')).toBe(true)
    await press('Ladda om (dina ändringar försvinner)')
    expect(control('Namn').value).toBe('Annat namn')
    refusal = null
    await submit()
    expect(sent[1]).toMatchObject({ body: { name: 'Annat namn', version: 9 } })
  })

  it('adds, moves and removes specifications in both languages', async () => {
    bikes = [adminBike('gs-550', { specs: [
      { label: 'Motor', labelEn: 'Engine', value: '550 cc', valueEn: '' },
      { label: 'Vikt', labelEn: 'Weight', value: '200 kg', valueEn: '' },
    ] })]
    const { page, press, submit } = await open('/admin/mc/gs-550')
    const button = (name: string) => page.find((element) => element.getAttribute('aria-label') === name)
    await press('Lägg till rad')
    const inputs = button('Ta bort rad 3').closest('li')!.all().filter((element) => element.tagName === 'INPUT')
    for (const [i, value] of ['Lack', 'Paint', 'Brun', 'Brown'].entries()) {
      Object.assign(inputs[i], { value })
      await send('input', inputs[i])
    }
    const handle = button('Flytta rad 3')
    Object.assign(handle.closest('ul')!, { children: [1, 2, 3] })
    await send('keydown', handle, { key: 'ArrowUp' })
    await settleMove()
    await click(button('Ta bort rad 1'))
    await submit()
    expect(sent[0].body?.specs).toEqual([
      { label: 'Lack', labelEn: 'Paint', value: 'Brun', valueEn: 'Brown' },
      { label: 'Vikt', labelEn: 'Weight', value: '200 kg', valueEn: '' },
    ])
  })
})

describe('the sounds', () => {
  let audio: ReturnType<typeof fakeAudio>
  beforeEach(() => {
    audio = fakeAudio()
    vi.stubGlobal('requestAnimationFrame', () => 0)
    vi.stubGlobal('cancelAnimationFrame', () => {})
    recordings = [recording('harley', { rev: { audioUrl: '/rev.mp3', start: 0, end: 2 } }), recording('singel')]
    bikes = [adminBike('ktm', { engineRecording: recordings[1] }), adminBike('crf', { engineRecording: recordings[1] })]
  })
  const slider = (page: FakeElement, name: string) =>
    page.find((element) => element.getAttribute('role') === 'slider' && element.getAttribute('aria-label') === name)

  /** Kortet för en del av en motor. */
  const pick = async (page: FakeElement, part: string) => {
    await click(page.find((element) => element.getAttribute('class') === 'sound-part-pick' && element.textContent.startsWith(part)))
    await settle()
  }

  it('are listed with the bikes that use them', async () => {
    const { has } = await open('/admin/mc/sounds')
    expect(has('harleyAnvänds inte av någon hoj')).toBe(true)
    expect(has('singelAnvänds av ktm, crf')).toBe(true)
  })

  it('can be edited with the arrow keys, and are saved with the version that was read', async () => {
    const { page, press, has, hasUnsavedChanges } = await open('/admin/mc/sounds')
    await press('Redigera')
    await send('keydown', slider(page, 'Tomgång från'), { key: 'ArrowRight', shiftKey: true })
    await pick(page, 'Varva')
    await send('keydown', slider(page, 'Varva till'), { key: 'ArrowLeft', shiftKey: false })
    expect(hasUnsavedChanges()).toBe(true)
    await send('submit', page.find((element) => element.tagName === 'FORM'))
    await settle()
    expect(sent).toMatchObject([{ method: 'PUT', url: '/api/admin/sounds/harley', body: { start: 0, startEnd: 3, loopStart: 3.1, loopEnd: 9, rev: { audioUrl: '/rev.mp3', start: 0, end: 1.99 }, leave: null, version: 2 } }])
    expect(has('Ljudet är sparat')).toBe(true)
    expect(hasUnsavedChanges()).toBe(false)
  })

  it('say when they have been changed somewhere else', async () => {
    refusal = problem(409, 'Version conflict')
    const { page, press, has } = await open('/admin/mc/sounds')
    await press('Redigera')
    await send('keydown', slider(page, 'Tomgång från'), { key: 'ArrowRight' })
    await send('submit', page.find((element) => element.tagName === 'FORM'))
    await settle()
    expect(has('Ljudet har ändrats någon annanstans')).toBe(true)
  })
  it('are put in the garage directly from the list', async () => {
    recordings = [recording('blues', { category: 'MUSIC', placement: 'SPEAKERS' }), recording('klick', { category: 'EFFECT' })]
    const { page, control } = await open('/admin/mc/sounds')
    const music = control('Spelas i högtalarna')
    Object.assign(music, { checked: false })
    await click(music)
    await settle()
    const effect = page.find((element) => element.tagName === 'SELECT')
    Object.assign(effect, { value: 'LAMP' })
    await send('change', effect)
    await settle()
    expect(sent.map(({ url, body }) => [url, body?.placement, body?.version])).toEqual([
      ['/api/admin/sounds/blues', null, 2], ['/api/admin/sounds/klick', 'LAMP', 2],
    ])
  })

  /** Väljer vad det är för ljud. */
  const kind = async (choice: FakeElement) => {
    Object.assign(choice, { checked: true })
    await click(choice)
    await settle()
  }

  async function openFile(name = 'Bandit_idle.m4a', content = 'ftypM4A') {
    const opened = await open('/admin/mc/sounds')
    const input = opened.page.find((element) => element.getAttribute('aria-label') === 'Öppna ljudfil')
    Object.assign(input, { files: [new File([content], name)] })
    await send('change', input)
    await settle()
    const save = async () => {
      await send('submit', opened.page.find((element) => element.tagName === 'FORM'))
      await settle()
    }
    return { ...opened, save }
  }

  it('are cut from a file, which is sent as WAV when the server does not take it', async () => {
    const { page, control, fill, save, has } = await openFile()
    await kind(control('Effekt'))
    await send('keydown', slider(page, 'Till'), { key: 'PageDown', shiftKey: true })
    await fill('Namn', 'Klick')
    await save()
    expect(sent).toMatchObject([{ method: 'POST', url: '/api/admin/sounds', body: { name: 'Klick', category: 'EFFECT', start: '0', loopEnd: '7' } }])
    const file = sent[0].body?.file as File
    expect([file.name, await file.slice(0, 4).text()]).toEqual(['Klick.wav', 'RIFF'])
    expect(has('"Klick" är sparat')).toBe(true)
  })

  it('keep looping while the part is changed, until it is stopped', async () => {
    const { page, control, press } = await openFile()
    await kind(control('Musik'))
    await press('Lyssna på biten')
    expect(audio.sources().at(-1)?.loop).toBeFalsy()
    await press('Loopa')
    expect(audio.sources().at(-1)).toMatchObject({ loop: true, loopEnd: 12 })
    await send('keydown', slider(page, 'Till'), { key: 'PageDown', shiftKey: true })
    await settle(300)
    expect(audio.playing()).toBe(1)
    // Biten är 7 sekunder nu, och den börjar två sekunder före skarven.
    expect(audio.sources().at(-1)).toMatchObject({ loop: true, loopEnd: 7, startedAt: [0, 5] })
    await press('Stoppa')
    expect(audio.playing()).toBe(0)
  })

  it('are heard once when they are effects', async () => {
    const { page, control, press } = await openFile()
    await kind(control('Musik'))
    await press('Loopa')
    await kind(control('Effekt'))
    expect(page.all().some(is('BUTTON', 'Loopa'))).toBe(false)
    await press('Lyssna på biten')
    expect(audio.sources().at(-1)?.loop).toBeFalsy()
  })

  it('are sent unchanged when the whole file is saved', async () => {
    const { save } = await openFile('Bandit_idle.mp3', 'ID3 content')
    await save()
    expect(sent).toMatchObject([{ body: { name: 'Bandit idle', category: 'ENGINE' } }])
    expect((sent[0].body?.file as File).name).toBe('Bandit_idle.mp3')
  })

  it('have an engine with all its parts in one file', async () => {
    const { page, save, has } = await openFile('Harley.mp3', 'ID3 content')
    await pick(page, 'Varva')
    await send('keydown', slider(page, 'Varva till'), { key: 'PageDown', shiftKey: true })
    await pick(page, 'Åk iväg')
    expect(has('Du markerar nu: Åk iväg')).toBe(true)
    await save()
    expect(sent).toMatchObject([{ body: { category: 'ENGINE', loopStart: '0', loopEnd: '12', revStart: '9', revEnd: '9.2', leaveStart: '9', leaveEnd: '12' } }])
    expect((sent[0].body?.file as File).name).toBe('Harley.mp3')
  })

  it('can leave out a part again', async () => {
    const { page, save } = await openFile()
    await pick(page, 'Varva')
    await click(page.find((element) => element.getAttribute('aria-label') === 'Ta bort Varva'))
    await settle()
    await save()
    expect(sent[0].body).not.toHaveProperty('revStart')
  })

  it('test ride the whole engine, and turn the button red meanwhile', async () => {
    const { page, press } = await openFile()
    await press('Provkör')
    const stop = page.find(is('BUTTON', 'Stoppa'))
    expect(stop.getAttribute('class')).toBe('ap-btn play stop')
    expect(audio.sources().at(-1)).toMatchObject({ loop: true })
    await click(stop)
    expect(audio.playing()).toBe(0)
  })

  it('can become a part that is missing in an engine', async () => {
    const { control, save } = await openFile()
    await kind(control('Del till en motor'))
    await save()
    expect(sent).toMatchObject([{ method: 'PUT', url: '/api/admin/sounds/harley/parts/REV', body: { start: '0', end: '12' } }])
  })
})
