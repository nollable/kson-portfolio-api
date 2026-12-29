import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Translated, WeatherResponse } from '../../api/types'
import { CLICK_ANIMATIONS, CLICK_MOVES, type ClickMove, IDLE_MOVES } from '../../site/moves'
import { click, installFakeDom, render, send } from '../../test/fakeDom'

vi.mock('./CvButton', () => ({ default: () => null }))
vi.mock('./ContactDialog', () => ({ default: () => null }))

let weather: WeatherResponse
const asked: string[] = []

const line = (sv: string): Translated => ({ sv, en: '' })

/** Kontaktkortet med de här replikerna. */
async function card(...lines: Translated[]) {
  const { setLists } = await import('../../site/lists')
  setLists({ lines })
  const ContactCard = (await import('./ContactCard')).default
  const { page, unmount } = await render(<QueryClientProvider client={new QueryClient()}><ContactCard /></QueryClientProvider>)
  const byClass = (name: string) => page.find((element) => element.getAttribute('class') === name)
  return {
    unmount,
    images: () => page.all().filter((element) => element.tagName === 'IMG').map((element) => element.getAttribute('src') ?? ''),
    text: () => page.textContent,
    bubble: () => byClass('contact-bubble').textContent,
    /** Klasserna på det som ligger i rutan med figuren, underifrån och upp. */
    stage: () => byClass('contact-stage').childNodes.map((element) => element.getAttribute('class') ?? ''),
    /** Klasserna på vädret i scenen. */
    sky: () => page.find((element) => element.getAttribute('class')?.startsWith('scene ') ?? false).childNodes.map((element) => element.getAttribute('class')),
    figure: () => page.find((element) => element.getAttribute('class')?.startsWith('figure ') ?? false),
    point: () => send('mouseover', byClass('contact')),
    clickFigure: () => click(byClass('contact-avatar')),
    waitForText: () => act(() => vi.advanceTimersByTimeAsync(2000)),
  }
}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  installFakeDom()
  weather = { available: false }
  asked.length = 0
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url)
    return Response.json(weather)
  })
  vi.stubGlobal('navigator', { userAgent: '', sendBeacon: () => true })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the speech bubble', () => {
  it.each([
    ['the only line', [line('Hej!')], 'Hej!'],
    ['the next line when it is the same', [line('Hej!'), line('Hej!')], 'Hej!'],
    ['the next line', [line('Hej!'), line('Hallå där!')], 'Hallå där!'],
  ])('writes %s after a click on the figure', async (_, lines, next) => {
    const { bubble, clickFigure, waitForText, unmount } = await card(...lines)
    await waitForText()
    expect(bubble()).toBe('Hej!')
    await clickFigure()
    expect(bubble()).toBe('')
    await waitForText()
    expect(bubble()).toBe(next)
    await unmount()
  })
})

describe('the weather', () => {
  const rain = (time = new Date().toISOString()): WeatherResponse => ({ available: true, temperature: 4.2, type: 'RAIN', time })

  it('replaces the first line, dresses the figure and names SMHI', async () => {
    weather = rain()
    const { bubble, images, text, clickFigure, waitForText, unmount } = await card(line('Hej!'), line('Hallå där!'))
    await waitForText()
    expect(bubble()).toBe('Hej! 4° och regn i Stockholm.')
    expect(images().some((src) => src.includes('body-raincoat-arms'))).toBe(true)
    expect(text()).toContain('4° regn · Väder från SMHI')
    await clickFigure()
    await waitForText()
    expect(bubble()).toBe('Hallå där!')
    expect(text()).toContain('4° regn · Väder från SMHI')
    await unmount()
  })

  it.each<[string, () => WeatherResponse]>([
    ['unknown', () => ({ available: false })],
    ['too old', () => rain(new Date(Date.now() - 4 * 60 * 60_000).toISOString())],
  ])('that is %s gives the usual line and clothes', async (_, answer) => {
    weather = answer()
    const { bubble, images, text, waitForText, unmount } = await card(line('Hej!'))
    await waitForText()
    expect(bubble()).toBe('Hej!')
    expect(images()).toHaveLength(1)
    expect(text()).not.toContain('SMHI')
    await unmount()
  })

  it('is not asked for when it is turned off', async () => {
    weather = rain()
    const { setWeatherOn } = await import('../../site/weather')
    setWeatherOn({ enabled: false })
    const { bubble, waitForText, unmount } = await card(line('Hej!'))
    await waitForText()
    expect(bubble()).toBe('Hej!')
    expect(asked).toEqual([])
    await unmount()
  })
})

describe('the scene', () => {
  const rain: WeatherResponse = { available: true, temperature: 4.2, type: 'RAIN', time: '2026-12-21T11:00:00Z' }
  beforeEach(() => vi.setSystemTime('2026-12-21T11:00:00Z'))

  it('shows the time of day and the weather, below the bubble and the figure', async () => {
    weather = rain
    const { stage, sky, waitForText, unmount } = await card(line('Hej!'))
    await waitForText()
    expect(stage()).toEqual(['scene scene-day', 'contact-bubble', 'contact-avatar'])
    expect(sky()).toEqual(['scene-clouds', 'scene-rain'])
    await unmount()
  })

  it('shows only the time of day when the weather is turned off', async () => {
    weather = rain
    const { setWeatherOn } = await import('../../site/weather')
    setWeatherOn({ enabled: false })
    const { stage, sky, waitForText, unmount } = await card(line('Hej!'))
    await waitForText()
    expect(stage()).toContain('scene scene-day')
    expect(sky()).toEqual([])
    await unmount()
  })

  it('is not there when it is turned off', async () => {
    weather = rain
    const { setFeatures } = await import('../../site/features')
    setFeatures({ scene: false })
    const { stage, waitForText, unmount } = await card(line('Hej!'))
    await waitForText()
    expect(stage()).toEqual(['contact-bubble', 'contact-avatar'])
    await unmount()
  })
})

describe('the movements', () => {
  const choose = async (moves: { idle?: (typeof IDLE_MOVES)[number]; click?: ClickMove }) =>
    (await import('../../site/figure')).setFigure(moves)

  it('are the bob and the pop as standard', async () => {
    const { figure, clickFigure, unmount } = await card(line('Hej!'))
    expect(figure().getAttribute('class')).toBe('figure idle-bob')
    await clickFigure()
    expect(figure().played).toEqual([CLICK_ANIMATIONS.pop.frames])
    await unmount()
  })

  it.each(IDLE_MOVES)('%s is used at rest', async (idle) => {
    await choose({ idle })
    const { figure, unmount } = await card(line('Hej!'))
    expect(figure().getAttribute('class')).toBe(`figure idle-${idle}`)
    await unmount()
  })

  it.each(CLICK_MOVES)('%s is played at every click, on the whole figure', async (move) => {
    await choose({ click: move })
    const { figure, clickFigure, unmount } = await card(line('Hej!'))
    await clickFigure()
    await clickFigure()
    const { frames } = CLICK_ANIMATIONS[move]
    expect(figure().played).toEqual([frames, frames])
    await unmount()
  })

  it.each<[ClickMove, number]>([['pop', 1], ['spin', 0]])('%s is played %i times when the card is pointed at', async (move, times) => {
    await choose({ click: move })
    const { figure, point, unmount } = await card(line('Hej!'))
    await point()
    expect(figure().played).toHaveLength(times)
    await unmount()
  })

  it('are not played for those who prefer reduced motion', async () => {
    Object.assign(window, { matchMedia: (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)', addEventListener: () => {}, removeEventListener: () => {} }) })
    const { figure, point, clickFigure, unmount } = await card(line('Hej!'))
    await point()
    await clickFigure()
    expect(figure().played).toEqual([])
    await unmount()
  })
})

describe('the face', () => {
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
  const has = (images: string[], name: string) => images.some((src) => src.includes(name))
  const setFigure = async (saved: Parameters<typeof import('../../site/figure').setFigure>[0]) =>
    (await import('../../site/figure')).setFigure(saved)
  const preferLessMotion = () => Object.assign(window, {
    matchMedia: (query: string) => ({ matches: query === '(prefers-reduced-motion: reduce)', addEventListener: () => {}, removeEventListener: () => {} }),
  })
  afterEach(() => vi.restoreAllMocks())

  it('smiles for a while after a click', async () => {
    const { images, clickFigure, unmount } = await card(line('Hej!'))
    await clickFigure()
    expect(has(images(), 'me-arms-smile')).toBe(true)
    await wait(1700)
    expect(has(images(), 'me-arms-smile')).toBe(false)
    await unmount()
  })

  it('winks after a click when the wink is chosen', async () => {
    await setFigure({ click: 'wink' })
    const { images, clickFigure, unmount } = await card(line('Hej!'))
    await clickFigure()
    expect(has(images(), 'me-arms-wink')).toBe(true)
    await wait(800)
    expect(has(images(), 'me-arms-wink')).toBe(false)
    await unmount()
  })

  it.each([['raises an eyebrow', 0, 'me-arms-brow'], ['blinks', 0.5, 'me-arms-blink']])('%s now and then', async (_, random, name) => {
    vi.spyOn(Math, 'random').mockReturnValue(random)
    const { images, unmount } = await card(line('Hej!'))
    expect(has(images(), name)).toBe(false)
    await wait(2200 + random * 3000 + 10)
    expect(has(images(), name)).toBe(true)
    await wait(1200)
    expect(has(images(), name)).toBe(false)
    await unmount()
  })

  it('only blinks for those who prefer reduced motion', async () => {
    preferLessMotion()
    vi.spyOn(Math, 'random').mockReturnValue(0)
    await setFigure({ extra: 'parrot' })
    const { images, clickFigure, unmount } = await card(line('Hej!'))
    await clickFigure()
    expect(has(images(), 'me-arms-smile')).toBe(false)
    await wait(2210)
    expect(has(images(), 'me-arms-blink')).toBe(true)
    await wait(1800)
    expect(has(images(), 'flap-arms')).toBe(false)
    await unmount()
  })

  it('the parrot flaps now and then', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    await setFigure({ extra: 'parrot' })
    const { images, unmount } = await card(line('Hej!'))
    expect(has(images(), 'extra-parrot-arms')).toBe(true)
    await wait(4010)
    expect(has(images(), 'flap-arms')).toBe(true)
    await wait(600)
    expect(has(images(), 'flap-arms')).toBe(false)
    await unmount()
  })
})
