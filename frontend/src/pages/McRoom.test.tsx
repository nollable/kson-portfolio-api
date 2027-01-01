import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GarageSettings, MotorcycleCard, SiteSettings, SoundClip } from '../api/types'
import roomCss from '../components/mc/room/Room.css?raw'
import { fakeAudio } from '../test/fakeAudio'
import { testBike } from '../test/testBike'
import type { Language } from '../i18n'
import { click, type FakeElement, installFakeDom, render, send } from '../test/fakeDom'

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  sounds = []
})
/** Sidor som är öppna i testet. De stängs efteråt, annars fortsätter de att hämta och räkna i nästa test. */
const opened: (() => Promise<void>)[] = []

afterEach(async () => {
  for (const close of opened.splice(0)) await close()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const PHOTOS = ['1', '2', '3', '4'].map((id) => ({ id, imageUrl: `/${id}.jpg`, width: 4, height: 3, alt: '', altEn: '', cover: id === '2' }))
const LOG = [{ id: 'l', date: '2026-12-24', title: 'Ny kedja', titleEn: '', motorcycleSlug: 'gs', motorcycleName: 'Suzuki GS 550' }]

/** Ljuden ur biblioteket. */
let sounds: SoundClip[] = []

function respond(url: string, cards: MotorcycleCard[]) {
  if (url === '/api/garage-sounds') return Response.json(sounds)
  if (url.endsWith('.mp3')) return new Response(new Uint8Array(4))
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

/** Knapptryckningarna som har räknats. */
let clicks: string[] = []

async function open(
  cards: MotorcycleCard[], garage?: Partial<GarageSettings>, language: Language = 'sv', address = '/mc', site: Partial<SiteSettings> = {},
) {
  clicks = []
  vi.stubGlobal('navigator', { userAgent: '' })
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url !== '/api/events') return respond(url, cards)
    const { type, target } = JSON.parse(String(init?.body)) as { type: string; target: string }
    if (type === 'click') clicks.push(target)
    return new Response(null, { status: 204 })
  })
  await (await import('../i18n')).default.changeLanguage(language)
  const { applySite } = await import('../site/site')
  applySite({ texts: {}, garage, ...site })
  // Rummet laddas lazy. Här är det redan hämtat, så att testet inte behöver vänta på det.
  await import('../components/mc/room/Room')
  const McPage = (await import('./McPage')).default
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { page, unmount } = await render(
    <QueryClientProvider client={client}><MemoryRouter initialEntries={[address]}><McPage /><Address /></MemoryRouter></QueryClientProvider>)
  opened.push(unmount)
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

/** Det som går att klicka på i mancaven när alla prylar är på. */
const mancave = (tv: string, snake: string, cones: string, speaker: string, rack: string, pool: string, computer: string) => [
  [speaker, null], [tv, '/mc#kontrollforlust'], [speaker, null], [snake, '/mc#luftslangen'], [cones, '/mc#kontrollforlust'],
  [rack, '/#homelab'], [pool, null], [computer, null],
]
const SWEDISH = mancave('KONtrollförlust på tv:n', 'Luftslangen', 'KONtrollförlust', 'Högtalare', 'Serverracket, till homelab', 'Biljard',
  'Datorn, öppnar terminalen')
const ENGLISH = mancave('Cone Rage on the TV', 'The air hose', 'Cone Rage', 'Speaker', 'The server rack, to the homelab', 'Pool table',
  'The computer, opens the terminal')
/** Småsakerna på golvet, som finns i varje rum med en ledig plats. De provas i extras.test.tsx. */
const SWEDISH_FLOOR = [['Ledig plats', null], ['Katten', null]]
const ENGLISH_FLOOR = [['Free spot', null], ['The cat', null]]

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

  it('has a link with a name on every bike, also the sold ones', async () => {
    const { hotspots } = await open([parked, ...sold(1)], room)
    expect(hotspots()).toEqual([
      ['sold-1, såld', '/mc#sold-1'], ['Mekbänken', '/mc#mekbanken'], ...SWEDISH, ['Suzuki GS 550, 1978', '/mc#gs'], ...SWEDISH_FLOOR,
    ])
  })

  it('is in English too', async () => {
    const { hotspots, button } = await open(sold(1), room, 'en')
    expect(hotspots()).toEqual([['sold-1, sold', '/mc#sold-1'], ['The workbench', '/mc#mekbanken'], ...ENGLISH, ...ENGLISH_FLOOR])
    expect(button('Man cave')).toBeTruthy()
  })

  it('lists every bike, also those that do not fit in the room', async () => {
    const { hotspots, list } = await open([parked, testBike('homeless'), ...sold(8)], room)
    expect(hotspots()).toHaveLength(1 + 6 + 1 + SWEDISH.length + SWEDISH_FLOOR.length)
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

  it('has five buttons for the camera, two of them only on a phone', async () => {
    const { withClass } = await open([parked], room)
    expect(withClass('room-zones')[0].all().map(({ textContent }) => textContent)).toEqual(['Minnen', 'Vänster', 'Mekhörnan', 'Höger', 'Mancave'])
    expect(withClass('phone-only').map(({ textContent }) => textContent)).toEqual(['Vänster', 'Höger'])
  })

  it('enlarges the pixels without blurring them', () => {
    expect(roomCss).toMatch(/\.room-canvas \{[^}]*image-rendering: pixelated/)
  })

  it('has no hover that sticks on a touch screen', () => {
    const withoutHoverBlock = roomCss.replace(/@media \(hover: hover\) \{[\s\S]*?\n\}/, '')
    expect(roomCss).toContain('.room button:hover')
    expect(withoutHoverBlock).not.toContain(':hover')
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

  it('closes with a click beside it, but not with one in it, on a button or the second in a double click', async () => {
    const { page, hotspot, panel, button, isOpen, address, withClass } = await open([parked], room)
    const beside = () => withClass('room-view')[0]
    await click(hotspot('gs'))
    await click(beside())
    expect(address().textContent).toBe('/mc#gs')
    await wait(ROLLED)
    await click(panel())
    await click(button('Lampa'))
    await send('click', beside(), { detail: 2 })
    // Man markerar text i panelen och släpper utanför.
    await send('pointerdown', panel())
    await click(beside())
    expect(isOpen()).toBe(true)
    await send('pointerdown', page)
    await click(page)
    expect(isOpen()).toBe(false)
    expect(address().textContent).toBe('/mc')
  })

  it('does not close a game with a click beside it', async () => {
    const { withClass, isOpen } = await open([parked], room, 'sv', '/mc#luftslangen')
    await wait(20)
    await click(withClass('room-view')[0])
    expect(isOpen()).toBe(true)
  })

  it('opens from the address, and an unknown one only shows the garage', async () => {
    const known = await open([parked], room, 'sv', '/mc#gs')
    await wait(ROLLED)
    expect(known.isOpen()).toBe(true)
    await known.unmount()
    const unknown = await open([parked], room, 'sv', '/mc#finns-inte')
    await wait(ROLLED)
    expect(unknown.isOpen()).toBe(false)
    expect(unknown.withClass('room-hotspot')).toHaveLength(2 + SWEDISH.length + SWEDISH_FLOOR.length)
  })

  it('waits longer for a sold one, which has further to roll', async () => {
    const { hotspot, panel, isOpen } = await open(sold(1), room)
    await click(hotspot('sold-1'))
    await wait(ROLLED)
    expect(isOpen()).toBe(false)
    await wait(ROLLED)
    expect(isOpen()).toBe(true)
    expect(panel().textContent).toContain('Såld')
  })

  it('opens at once from the list for a sold one that does not fit, since nothing rolls out', async () => {
    const { withClass, isOpen } = await open(sold(7), room, 'sv', '/mc#sold-7')
    await wait(20)
    expect(isOpen()).toBe(true)
    expect(withClass('room-hotspot').some((spot) => spot.getAttribute('data-target') === 'sold-7')).toBe(false)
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

describe('the sound', () => {
  const room = { view: 'ROOM' } as const
  const loud = testBike('loud', { engineSound: 'FOUR', garageSpot: 'LEFT_1' })

  it('starts the engine from the panel, and stops it when the panel closes', async () => {
    const audio = fakeAudio()
    const { page, hotspot, button, address } = await open([loud], room)
    await click(hotspot('loud'))
    await wait(700)
    expect(audio.playing()).toBe(0)
    await click(button('Starta motorn'))
    expect(audio.playing()).toBe(1)
    expect(button('Stäng av motorn')).toBeTruthy()
    await send('keydown', page, { key: 'Escape' })
    expect(audio.playing()).toBe(0)
    // Den går inte igång av sig själv nästa gång.
    expect(address().textContent).toBe('/mc')
    await click(hotspot('loud'))
    await wait(700)
    expect(button('Starta motorn')).toBeTruthy()
    expect(audio.playing()).toBe(0)
  })

  it('plays a recorded engine, with a throttle and the name of the one who recorded it', async () => {
    const audio = fakeAudio()
    const recorded = testBike('harley', {
      garageSpot: 'LEFT_1', engineRecording: {
        id: '1', name: 'Harley', category: 'ENGINE', placement: null, audioUrl: '/a.mp3', start: 0, startEnd: null, loopStart: 3, loopEnd: 9, volume: 1, version: 0,
        rev: { audioUrl: '/rev.mp3', start: 0, end: 2 }, leave: null, credit: 'Someone, CC BY 4.0', sourceUrl: 'https://freesound.org/s/1/',
      },
    })
    const { page, hotspot, button, panel } = await open([recorded], room)
    await click(hotspot('harley'))
    await wait(700)
    expect(panel().textContent).toContain('Motorljud: Someone, CC BY 4.0')
    expect(panel().textContent).not.toContain('Gasa')
    vi.stubGlobal('fetch', async () => new Response(new Uint8Array(4)))
    await click(button('Starta motorn'))
    await wait(20)
    await click(button('Gasa'))
    await wait(20)
    expect(audio.sources()).toMatchObject([{ loop: true, loopStart: 3 }, { startedAt: [0, 0, 2] }])
    await send('keydown', page, { key: 'Escape' })
    expect(audio.playing()).toBe(0)
  })

  describe('an engine with a sound for riding away', () => {
    const recorded = testBike('harley', {
      garageSpot: 'LEFT_1', engineRecording: {
        id: '1', name: 'Harley', category: 'ENGINE', placement: null, audioUrl: '/a.mp3', start: 0, startEnd: null, loopStart: 0, loopEnd: 4,
        volume: 1, version: 0, rev: null, leave: { audioUrl: '/a.mp3', start: 5, end: 9 }, credit: '', sourceUrl: '',
      },
    })
    async function running() {
      const audio = fakeAudio()
      const opened = await open([recorded], room)
      await click(opened.hotspot('harley'))
      await wait(700)
      await click(opened.button('Starta motorn'))
      await wait(20)
      return { ...opened, audio }
    }

    it('rides away when the panel is closed, but falls silent when you leave the page', async () => {
      const { audio, page, unmount } = await running()
      await send('keydown', page, { key: 'Escape' })
      await wait(20)
      expect(audio.sources().at(-1)).toMatchObject({ startedAt: [0, 5, 4] })
      expect(audio.playing()).toBe(2)
      await unmount()
      expect(audio.playing()).toBe(0)
    })

    it('is just turned off with the button', async () => {
      const { audio, button } = await running()
      await click(button('Stäng av motorn'))
      await wait(20)
      expect(audio.sources()).toHaveLength(1)
      expect(audio.playing()).toBe(0)
    })

    it('does not ride away when you leave the page with the engine running', async () => {
      const { audio, unmount } = await running()
      await unmount()
      await wait(20)
      expect(audio.sources()).toHaveLength(1)
      expect(audio.playing()).toBe(0)
    })
  })

  describe('from the library', () => {
    const clip = (category: SoundClip['category'], placement: SoundClip['placement'], own: Partial<SoundClip> = {}): SoundClip => ({
      id: placement ?? '', name: 'Ljudet', category, placement, audioUrl: `/${placement}.mp3`, start: 0, startEnd: null, loopStart: 0, loopEnd: 5, volume: 1,
      rev: null, leave: null, credit: '', sourceUrl: '', version: 0, ...own,
    })
    async function openWith(clips: SoundClip[]) {
      const audio = fakeAudio()
      sounds = clips
      const opened = await open([parked], room)
      await wait(20)
      return { ...opened, audio }
    }

    it('plays the music in the speakers', async () => {
      const { audio, button } = await openWith([clip('MUSIC', 'SPEAKERS')])
      await click(button('Musik'))
      await wait(20)
      expect(audio.sources()).toMatchObject([{ loop: true, loopEnd: 5 }])
      await click(button('Musik'))
      expect(audio.playing()).toBe(0)
    })

    it('plays an effect when the lamp is switched', async () => {
      const { audio, button } = await openWith([clip('EFFECT', 'LAMP')])
      expect(audio.started()).toBe(0)
      await click(button('Lampa'))
      await wait(20)
      expect(audio.sources()).toMatchObject([{ startedAt: [0, 0, 5] }])
    })

    it('has a button for the ambience only when there is some, and names those who made the sounds', async () => {
      const { audio, button, page } = await openWith([clip('AMBIENCE', 'BACKGROUND', { credit: 'Regnmakaren' })])
      expect(audio.started()).toBe(0)
      await click(button('Miljöljud'))
      await wait(20)
      expect(audio.playing()).toBe(1)
      expect(page.textContent).toContain('Ljud i garaget: Ljudet: Regnmakaren')
      await click(button('Miljöljud'))
      expect(audio.playing()).toBe(0)
    })

    it('has no button for the ambience otherwise', async () => {
      const { page } = await openWith([])
      expect(page.textContent).not.toContain('Miljöljud')
    })
  })

  it('has no engine button for a bike without a sound', async () => {
    const { panel, isOpen } = await open([parked], room, 'sv', '/mc#gs')
    await wait(700)
    expect(isOpen()).toBe(true)
    expect(panel().textContent).not.toContain('Starta motorn')
  })

  it('plays music from the button and the speakers, and stops when you leave the page', async () => {
    const audio = fakeAudio()
    const { withClass, button, unmount } = await open([parked], room)
    const speaker = withClass('room-hotspot').find((spot) => spot.getAttribute('aria-label') === 'Högtalare')!
    await click(speaker)
    expect(button('Musik').getAttribute('aria-pressed')).toBe('true')
    await click(button('Musik'))
    expect(speaker.getAttribute('aria-pressed')).toBe('false')
    await click(button('Musik'))
    await wait(400)
    const played = audio.started()
    expect(played).toBeGreaterThan(0)
    await unmount()
    await wait(400)
    expect(audio.started()).toBe(played)
  })
})

describe('the games', () => {
  const room = { view: 'ROOM' } as const
  const keydown = async (target: FakeElement, key: string) => {
    let prevented = false
    const watch = (event: Event) => { prevented = event.defaultPrevented }
    window.addEventListener('keydown', watch)
    await send('keydown', target, { key })
    window.removeEventListener('keydown', watch)
    return prevented
  }

  it('opens the cone game with every bike, also the sold ones', async () => {
    const { panel, hotspot, withClass } = await open([parked, ...sold(2)], room)
    await click(hotspot('kontrollforlust'))
    await wait(20)
    const bikes = () => withClass('game-riders')[0].childNodes.map((bike) => [bike.getAttribute('aria-label'), bike.getAttribute('aria-pressed')])
    expect(bikes()).toEqual([['Suzuki GS 550, 1978', 'true'], ['sold-1', 'false'], ['sold-2', 'false']])
    await click(withClass('game-riders')[0].childNodes[2])
    expect(bikes().map(([, chosen]) => chosen)).toEqual(['false', 'false', 'true'])
    expect(panel().textContent).toContain('sold-2.  Rekord: 0 koner.')
  })

  it('remembers the bike', async () => {
    const saved = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) })
    const first = await open([parked, ...sold(1)], room, 'sv', '/mc#kontrollforlust')
    await wait(20)
    await click(first.withClass('game-riders')[0].childNodes[1])
    await first.unmount()
    const second = await open([parked, ...sold(1)], room, 'sv', '/mc#kontrollforlust')
    await wait(20)
    expect(second.withClass('game-riders')[0].childNodes[1].getAttribute('aria-pressed')).toBe('true')
  })

  it('keeps the page still only while you play', async () => {
    const { page, withClass, panel } = await open([parked], room, 'sv', '/mc#kontrollforlust')
    await wait(20)
    expect(await keydown(page, ' ')).toBe(false)
    expect(await keydown(page, 'ArrowDown')).toBe(false)
    expect(await keydown(withClass('game-screen')[0], ' ')).toBe(true)
    expect(panel().textContent).toContain('0 koner')
    expect(await keydown(page, ' ')).toBe(true)
    expect(await keydown(page, 'ArrowDown')).toBe(true)
    // Mellanslag på en knapp trycker på knappen.
    expect(await keydown(withClass('game-riders')[0].childNodes[0], ' ')).toBe(false)
    await send('keydown', page, { key: 'Escape' })
    expect(await keydown(page, ' ')).toBe(false)
  })

  it.each([
    ['luftslangen', 'phone', true, false],
    ['kontrollforlust', 'phone', true, false],
    ['luftslangen', 'computer', false, true],
    ['mekbanken', 'phone', true, true],
  ])('with %s open on a %s, the room can be reached only if the game is below it', async (target, _, phone, blocked) => {
    window.matchMedia = ((query: string) => ({
      matches: phone && query.includes('max-width: 720px'), addEventListener: () => {}, removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    const { withClass } = await open([parked], room, 'sv', `/mc#${target}`)
    await wait(20)
    expect(withClass('room-hotspots')[0].hasAttribute('inert')).toBe(blocked)
  })

  it('closes the game on a phone when you choose a bike in the room', async () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('max-width: 720px'), addEventListener: () => {}, removeEventListener: () => {},
    })) as unknown as typeof window.matchMedia
    const { withClass, hotspot, panel, address } = await open([parked], room, 'sv', '/mc#luftslangen')
    await wait(20)
    await click(hotspot('gs'))
    expect(address().textContent).toBe('/mc#gs')
    expect(withClass('room-hotspots')[0].hasAttribute('inert')).toBe(true)
    await wait(1500)
    expect(withClass('game-screen')).toHaveLength(0)
    expect(panel().textContent).toContain('Suzuki GS 550')
  })

  it('starts the air hose with the arrow keys and the buttons', async () => {
    const { withClass, panel, button } = await open([parked], room, 'sv', '/mc#luftslangen')
    await wait(20)
    expect(panel().textContent).toContain('Välj en riktning för att börja')
    expect(await keydown(withClass('game-screen')[0], 'ArrowUp')).toBe(true)
    expect(panel().textContent).toContain('0 muttrar')
    await click(button('Vänster'))
    expect(panel().textContent).toContain('0 muttrar')
  })
})

describe('the rest of the site', () => {
  const room = { view: 'ROOM' } as const
  const names = (hotspots: () => (string | null)[][]) => hotspots().map(([name]) => name)

  it('opens the terminal from the computer', async () => {
    const { withClass } = await open([parked], room)
    const { useTerminal, closeTerminal } = await import('../site/terminal')
    const Shown = () => (useTerminal() ? 'open' : 'closed')
    const terminal = await render(<Shown />)
    opened.push(terminal.unmount)
    expect(terminal.page.textContent).toBe('closed')
    await click(withClass('room-hotspot').find((spot) => spot.getAttribute('aria-label') === 'Datorn, öppnar terminalen')!)
    expect(terminal.page.textContent).toBe('open')
    await act(async () => closeTerminal())
    expect(terminal.page.textContent).toBe('closed')
  })

  it('has nothing to press at the computer when the terminal is turned off', async () => {
    const { hotspots } = await open([parked], room, 'sv', '/mc', { features: { terminal: false } })
    expect(names(hotspots)).not.toContain('Datorn, öppnar terminalen')
    expect(names(hotspots)).toContain('Serverracket, till homelab')
  })

  it('has no link on the server rack when the homelab section is hidden', async () => {
    const { hotspots } = await open([parked], room, 'sv', '/mc', { sections: [{ id: 'homelab', visible: false }] })
    expect(names(hotspots)).not.toContain('Serverracket, till homelab')
    expect(names(hotspots)).toContain('Datorn, öppnar terminalen')
  })
})

describe('the statistics', () => {
  const room = { view: 'ROOM' } as const

  it('count a bike that rolls out, and its engine only when it starts', async () => {
    fakeAudio()
    const { page, hotspot, button } = await open([testBike('loud', { engineSound: 'FOUR', garageSpot: 'LEFT_1' })], room)
    expect(clicks).toEqual([])
    await click(hotspot('loud'))
    await wait(700)
    expect(clicks).toEqual(['fun:garage-bike:loud'])
    await click(button('Starta motorn'))
    await click(button('Stäng av motorn'))
    await send('keydown', page, { key: 'Escape' })
    expect(clicks).toEqual(['fun:garage-bike:loud', 'fun:garage-engine'])
  })

  it('count a sold one that rolls out, but not one that does not fit in the room', async () => {
    const { hotspot } = await open(sold(1), room)
    await click(hotspot('sold-1'))
    await wait(20)
    expect(clicks).toEqual(['fun:garage-bike:sold-1'])
    await open(sold(7), room, 'sv', '/mc#sold-7')
    await wait(20)
    expect(clicks).toEqual([])
  })

  it('count the music only when it starts', async () => {
    fakeAudio()
    const { button } = await open([parked], room)
    await click(button('Musik'))
    await click(button('Musik'))
    expect(clicks).toEqual(['fun:garage-music'])
  })

  it.each([
    ['kontrollforlust', ' ', 'fun:garage-cones'],
    ['luftslangen', 'ArrowUp', 'fun:garage-snake'],
  ])('count %s when you play, not when you open it', async (game, key, target) => {
    const { withClass } = await open([parked], room, 'sv', `/mc#${game}`)
    await wait(20)
    expect(clicks).toEqual([])
    await send('keydown', withClass('game-screen')[0], { key })
    expect(clicks).toEqual([target])
  })
})
