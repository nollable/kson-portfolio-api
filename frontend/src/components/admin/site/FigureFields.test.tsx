import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Theme, WeatherResponse } from '../../../api/types'
import { type FigureClothes, STANDARD_CLOTHES } from '../../../site/clothes'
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
  const FigureFields = (await import('./FigureFields')).default
  function Fields() {
    const [clothes, setClothes] = useState<FigureClothes>(STANDARD_CLOTHES)
    const [weather, setWeather] = useState(weatherOn)
    return <FigureFields clothes={clothes} weather={weather} theme={theme} onClothes={setClothes} onWeather={setWeather} />
  }
  const { page, unmount } = await render(<QueryClientProvider client={new QueryClient()}><Fields /></QueryClientProvider>)
  const wears = (name: string) => page.all().some((element) => element.tagName === 'IMG' && element.getAttribute('src')?.includes(name))
  /** Uppifrån: tillbehör, huvud, ögon, hals, kropp. */
  const choose = async (place: number, value: string) => {
    const select = page.all().filter((element) => element.tagName === 'SELECT')[place]
    Object.assign(select, { value })
    await send('change', select)
  }
  return { page, unmount, wears, choose }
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
  await click(page.find((element) => element.tagName === 'BUTTON'))
  expect(wears('me-thumbs')).toBe(true)
  await unmount()
})
