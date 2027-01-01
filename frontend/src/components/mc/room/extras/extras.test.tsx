import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GarageSpot } from '../../../../api/types'
import { click, type FakeElement, installFakeDom, render, send } from '../../../../test/fakeDom'
import { recordingPen } from '../../../../test/recordingPen'
import { testBike } from '../../../../test/testBike'
import { FLOOR_SPOTS } from '../measures'
import { BED, catAt, isWalking, nextWalk } from './cat'
import { drawCone } from './cone'
import { drawConfetti } from './confetti'
import { savedProgress, totalOf, withFound } from './found'
import { gild } from './gold'
import { leanOf } from './wheelie'

// Bilden målas i en riktig webbläsare. Här räcker det att den blir klar.
class FakeImage {
  src = ''
  decode = async () => {}
}
const layer = {
  drawImage: () => {}, putImageData: () => {}, getImageData: () => ({ data: new Uint8ClampedArray(4) }),
  canvas: { toDataURL: () => 'data:image/png;base64,gold' },
}

let saved: Map<string, string>
let requests: string[]
let clicks: string[]
let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  saved = new Map()
  requests = []
  clicks = []
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) })
  vi.stubGlobal('navigator', { userAgent: '' })
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    if (url === '/api/events') clicks.push((JSON.parse(String(init?.body)) as { target: string }).target)
    else requests.push(url)
    return Response.json([])
  })
})
afterEach(async () => {
  await unmount()
  unmount = async () => {}
  vi.unstubAllGlobals()
})

const wait = (ms: number) => act(() => new Promise((done) => setTimeout(done, ms)))

async function open(taken: GarageSpot[], address = '/mc') {
  await (await import('../../../../i18n')).default.changeLanguage('sv')
  vi.doMock('../pen', async (original) => ({ ...await original<object>(), createLayer: () => layer }))
  vi.doMock('../RoomCanvas', () => ({ default: () => null }))
  vi.doMock('../useSprites', () => ({ useSprites: () => new Map() }))
  vi.stubGlobal('Image', FakeImage)
  const Room = (await import('../Room')).default
  const bikes = taken.map((spot) => testBike(spot.toLowerCase(), { garageSpot: spot }))
  const view = await render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[address]}><Room bikes={bikes} heading={null} /></MemoryRouter>
    </QueryClientProvider>)
  unmount = view.unmount
  const { page } = view
  const withClass = (name: string) => page.all().filter((element) => element.getAttribute('class')?.split(' ').includes(name))
  const named = (name: string): FakeElement | undefined => withClass('room-hotspot').find((spot) => spot.getAttribute('aria-label') === name)
  return {
    page, withClass, named,
    note: () => withClass('room-note')[0].textContent,
    press: async (name: string, times = 1) => { for (let i = 0; i < times; i++) await click(named(name)!) },
    type: async (word: string) => { for (const key of word) await send('keydown', page, { key }) },
    close: () => send('keydown', page, { key: 'Escape' }),
  }
}

describe('the room', () => {
  it('counts what you find, once each', async () => {
    const room = await open(['LEFT_1'])
    await room.press('Katten', 2)
    expect(room.note()).toBe('1 av 3 hemligheter')
    await room.press('Ledig plats', 2)
    expect(room.note()).toBe('1 av 3 hemligheter')
    await room.press('Ledig plats', 2)
    expect(room.note()).toBe('2 av 3 hemligheter')
    expect(clicks).toEqual(['fun:secret-1', 'fun:secret-2'])
  })

  it.each<[string, (room: Awaited<ReturnType<typeof open>>) => Promise<void>]>([
    ['five presses', (room) => room.press('Hojen på vridplattan', 5)],
    ['the word', (room) => room.type('wheelie')],
  ])('finds the third one with %s while a bike is out', async (_, act) => {
    const room = await open(['LEFT_1'], '/mc#left_1')
    await act(room)
    expect(room.note()).toBe('1 av 3 hemligheter')
    expect(clicks).toEqual(['fun:garage-bike:left_1', 'fun:secret-3'])
  })

  it('needs a bike on the turntable, and the whole word', async () => {
    const room = await open(['LEFT_1'])
    await room.type('wheelie')
    expect(room.named('Hojen på vridplattan')).toBeUndefined()
    await click(room.named('left_1')!)
    await room.press('Hojen på vridplattan', 4)
    await room.type('wheeli')
    expect(room.note()).toBe('')
  })

  it('gets one more bike when everything is found, but not in the list or from the server', async () => {
    const room = await open(['LEFT_1'], '/mc#left_1')
    await room.type('wheelie')
    await room.close()
    await room.press('Katten')
    await room.press('Ledig plats', 3)
    expect(room.note()).toBe('Alla 3! Något nytt står i garaget')
    await wait(10)
    expect(room.named('Guldhojen')?.getAttribute('href')).toBe('/mc#guldhojen')
    // Det på den första lediga platsen står kvar.
    expect(room.named('Ledig plats')).toBeTruthy()
    expect(room.withClass('room-list')[0].textContent).not.toContain('Guldhojen')

    await click(room.named('Guldhojen')!)
    await wait(700)
    const panel = room.withClass('room-panel')[0]
    expect(panel.textContent).toContain('Den syns bara för den som har hittat')
    expect(panel.all().filter(({ tagName }) => tagName === 'A')).toEqual([])
    expect(requests.filter((url) => url.includes('guld'))).toEqual([])
  })

  it('remembers it until the next visit, and lets you ride it in the game', async () => {
    saved.set('kson:garage-extras', JSON.stringify({ found: [1, 2, 3], done: true }))
    const room = await open(['LEFT_1'], '/mc#kontrollforlust')
    await wait(10)
    const riders = room.withClass('game-riders')[0].childNodes.map((rider) => rider.getAttribute('aria-label'))
    expect(riders).toEqual(['left_1', 'Guldhojen'])
    await room.close()
    await room.press('Katten')
    expect(room.note()).toBe('')
    expect(clicks).toEqual([])
  })

  it('is content with two when every spot is taken', async () => {
    const room = await open([...FLOOR_SPOTS], '/mc#left_1')
    expect(room.named('Ledig plats')).toBeUndefined()
    await room.type('wheelie')
    expect(room.note()).toBe('1 av 2 hemligheter')
    await room.close()
    await room.press('Katten')
    expect(room.note()).toBe('Alla 2! Något nytt finns i KONtrollförlust')
    await wait(10)
    expect(room.named('Guldhojen')).toBeUndefined()
  })
})

describe('the cat', () => {
  it('walks in a straight line and stops', () => {
    const walk = nextWalk(null, 1000, false)
    expect(catAt(walk, 1000)).toEqual(BED)
    expect(isWalking(walk, 1100)).toBe(true)
    expect(catAt(walk, 60_000)).toEqual(walk.to)
    expect(isWalking(walk, 60_000)).toBe(false)
  })

  it('turns from where it is', () => {
    const first = nextWalk(null, 0, false)
    const second = nextWalk(first, 1000, false, () => 0)
    expect(second.from).toEqual(catAt(first, 1000))
    expect(second.to).toEqual({ x: 180, y: 395 })
  })

  it('is there at once with prefers-reduced-motion', () => {
    const walk = nextWalk(null, 0, true)
    expect(catAt(walk, 0)).toEqual(walk.to)
  })
})

describe('what is saved', () => {
  it.each(['nonsense', '[]', '{"found":"1"}', 'null'])('%s is nothing', (text) => {
    saved.set('kson:garage-extras', text)
    expect(savedProgress()).toEqual({ found: [], done: false })
  })

  it('stays done when a spot becomes free later', () => {
    const two = withFound(withFound(savedProgress(), 1, false), 3, false)
    expect(two.done).toBe(true)
    expect(totalOf(two, true)).toBe(3)
    expect(withFound(two, 2, true).done).toBe(true)
  })
})

describe('the drawing', () => {
  it('leans the bike only while it lasts', () => {
    const wheelie = { slug: 'gs', since: 0 }
    expect(leanOf(wheelie, 'gs', 800)).toBeCloseTo(0.7)
    expect(leanOf(wheelie, 'gs', 1700)).toBe(0)
    expect(leanOf(wheelie, 'other', 800)).toBe(0)
  })

  it('swaps the cone after three knocks', () => {
    const colors = (knocks: number) => {
      const { pen, rects } = recordingPen()
      drawCone(pen, 'LEFT_1', knocks)
      return rects.map(({ color }) => color)
    }
    expect(colors(2)).toContain('#f47b20')
    expect(colors(3)).not.toContain('#f47b20')
  })

  it('stops raining', () => {
    const { pen, rects } = recordingPen()
    drawConfetti(pen, 0, 4000, '#fff')
    expect(rects).toEqual([])
    drawConfetti(pen, 0, 1500, '#fff')
    expect(rects.length).toBeGreaterThan(0)
  })

  it('is gold where there was something, and still see-through elsewhere', () => {
    const pixels = new Uint8ClampedArray([200, 200, 200, 255, 0, 0, 0, 0])
    gild(pixels)
    expect([...pixels.slice(0, 4)]).toEqual([255, 215, 90, 255])
    expect(pixels[7]).toBe(0)
  })
})
