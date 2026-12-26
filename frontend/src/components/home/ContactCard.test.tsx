import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Translated, WeatherResponse } from '../../api/types'
import { click, installFakeDom, render } from '../../test/fakeDom'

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
    expect(text()).toContain('SMHI')
    await clickFigure()
    await waitForText()
    expect(bubble()).toBe('Hallå där!')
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
