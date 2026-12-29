import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Theme, WeatherResponse } from '../../../api/types'
import { type FigureClothes, STANDARD_CLOTHES } from '../../../site/clothes'
import { STANDARD_LISTS } from '../../../site/lists'
import { CLICK_ANIMATIONS, type FigureMoves, STANDARD_MOVES } from '../../../site/moves'
import admin from '../../../i18n/locales/admin.sv.json'
import { click, installFakeDom, render, send } from '../../../test/fakeDom'

let asked = 0

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  vi.stubGlobal('navigator', { userAgent: '' })
  asked = 0
  vi.stubGlobal('fetch', async () => {
    asked++
    const snow: WeatherResponse = { available: true, temperature: -3, type: 'SNOW', time: new Date().toISOString() }
    return Response.json(snow)
  })
})

afterEach(() => vi.unstubAllGlobals())

const neutral: Theme = { mode: 'NEUTRAL', name: null }

async function open(weatherOn: boolean, theme = neutral) {
  await import('../../../i18n/admin')
  const FigureFields = (await import('./FigureFields')).default
  const FigurePreview = (await import('./FigurePreview')).default
  const { useOutfit } = await import('../../../site/figure')
  const { useFigure } = await import('../../home/useFigure')
  const { toForm } = await import('./siteForm')
  const saved = toForm({ texts: {} })
  function Fields() {
    const [clothes, setClothes] = useState<FigureClothes>(STANDARD_CLOTHES)
    const [moves, setMoves] = useState<FigureMoves>(STANDARD_MOVES)
    const [weather, setWeather] = useState(weatherOn)
    const outfit = useOutfit(clothes, weather, theme)
    const figure = useFigure(outfit)
    return (
      <>
        <FigurePreview form={{ ...saved, theme, moves, weather }} outfit={outfit} figure={figure} />
        <FigureFields
          clothes={clothes}
          moves={moves}
          weather={weather}
          weatherWaits={false}
          onClothes={setClothes}
          onMoves={setMoves}
          onWeather={setWeather}
          onTryMove={figure.play}
        />
      </>
    )
  }
  const { page, unmount } = await render(<QueryClientProvider client={new QueryClient()}><Fields /></QueryClientProvider>)
  const wears = (name: string) => page.all().some((element) => element.tagName === 'IMG' && element.getAttribute('src')?.includes(name))
  const chooseIn = async (index: number, value: string) => {
    const select = page.all().filter((element) => element.tagName === 'SELECT')[index]
    Object.assign(select, { value })
    await send('change', select)
  }
  /** Först: i vila och vid klick. */
  const chooseMove = (index: 0 | 1, value: string) => chooseIn(index, value)
  /** Sedan, uppifrån: tillbehör, huvud, ögon, hals, kropp. */
  const choose = (place: number, value: string) => chooseIn(place + 2, value)
  return { page, unmount, wears, choose, chooseMove }
}

it('the figure changes clothes at once, one place at a time', async () => {
  const { wears, choose, unmount } = await open(true)
  await vi.waitFor(() => expect(wears('body-winter-jacket')).toBe(true))
  await choose(1, 'cap')
  expect(wears('head-cap')).toBe(true)
  expect(wears('head-beanie')).toBe(false)
  expect(wears('body-winter-jacket')).toBe(true)
  await choose(4, 'NONE')
  expect(wears('body-')).toBe(false)
  await unmount()
})

it('the figure ignores the weather when it is turned off', async () => {
  const { wears, unmount } = await open(false)
  expect(wears('body-')).toBe(false)
  expect(asked).toBe(0)
  await unmount()
})

it('the figure wears the clothes of the theme in the form, before the weather', async () => {
  const { wears, choose, unmount } = await open(true, { mode: 'FIXED', name: 'christmas' })
  await vi.waitFor(() => expect(wears('neck-scarf')).toBe(true))
  expect(wears('head-santa')).toBe(true)
  expect(wears('body-christmas-sweater')).toBe(true)
  await choose(1, 'cap')
  expect(wears('head-cap')).toBe(true)
  await unmount()
})

it('shows the clothes in the other pose', async () => {
  const { page, wears, unmount } = await open(false)
  expect(wears('me-arms')).toBe(true)
  await click(page.find((element) => element.tagName === 'BUTTON' && element.textContent === admin.site.figure.pose))
  expect(wears('me-thumbs')).toBe(true)
  await unmount()
})

it('the figure shows a movement as soon as it is chosen', async () => {
  const { page, chooseMove, unmount } = await open(false)
  const figure = () => page.find((element) => element.getAttribute('class')?.startsWith('figure ') ?? false)
  expect(figure().getAttribute('class')).toBe('figure idle-bob')
  await chooseMove(0, 'nod')
  expect(figure().getAttribute('class')).toBe('figure idle-nod')
  expect(figure().played).toEqual([])
  await chooseMove(1, 'spin')
  expect(figure().played).toEqual([CLICK_ANIMATIONS.spin.frames])
  await unmount()
})

it('the figure winks as soon as the wink is chosen', async () => {
  const { wears, chooseMove, unmount } = await open(false)
  await chooseMove(1, 'wink')
  expect(wears('me-arms-wink')).toBe(true)
  await unmount()
})

it('the figure has the colours of the theme in the form, and says the weather first and then the lines', async () => {
  const { page, unmount } = await open(true, { mode: 'FIXED', name: 'christmas' })
  const stage = page.find((element) => element.getAttribute('class') === 'site-preview-stage')
  expect(stage.getAttribute('data-theme')).toBe('christmas')
  const says = () => page.find((element) => element.getAttribute('class') === 'contact-bubble').textContent
  await vi.waitFor(() => expect(says()).toContain('-3°'))
  await click(page.find((element) => element.getAttribute('class') === 'contact-avatar'))
  expect(says()).toBe(STANDARD_LISTS.lines[1].sv)
  await unmount()
})
