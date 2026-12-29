import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { SiteSettings, Theme, WeatherResponse } from '../api/types'
import { installFakeDom, render } from '../test/fakeDom'

let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  installFakeDom()
})

afterEach(async () => {
  await unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** Figuren på startsidan med det här temat inställt, utan väder. Ger det den har på sig. */
async function wearing(theme: Theme, now = '2027-12-13T22:59:00Z') {
  vi.setSystemTime(now)
  const { applySite } = await import('./site')
  const { useClothes, useOutfit } = await import('./figure')
  const { tryTheme } = await import('./theme')
  applySite({ texts: {}, theme, weather: { enabled: false } })
  const Outfit = () => JSON.stringify(useOutfit(useClothes()))
  const rendered = await render(<QueryClientProvider client={new QueryClient()}><Outfit /></QueryClientProvider>)
  unmount = rendered.unmount
  return { outfit: () => JSON.parse(rendered.page.textContent) as unknown, tryTheme }
}

const lucia = { head: 'lucia-crown', body: 'lucia-gown' }
const christmas = { head: 'santa', body: 'christmas-sweater' }

it.each([
  ['halloween', { head: 'witch-hat', body: 'skeleton-suit' }], ['christmas', christmas], ['midsummer', { head: 'midsummer-wreath' }], ['lucia', lucia],
  ['spring', {}],
])('the figure is dressed for %s', async (name, clothes) => {
  expect((await wearing({ mode: 'FIXED', name })).outfit()).toEqual(clothes)
})

it('the figure changes clothes when the date changes the theme', async () => {
  const { outfit } = await wearing({ mode: 'AUTO', name: null })
  expect(outfit()).toEqual(lucia)
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  expect(outfit()).toEqual(christmas)
})

it('the figure is dressed for the theme that is tried in the preview', async () => {
  const { outfit, tryTheme } = await wearing({ mode: 'NEUTRAL', name: null })
  expect(outfit()).toEqual({})
  await act(async () => tryTheme({ mode: 'FIXED', name: 'christmas' }))
  expect(outfit()).toEqual(christmas)
  await act(async () => tryTheme(null))
  expect(outfit()).toEqual({})
})

/** Det startsidan läser ur de sparade valen, med snö i Stockholm. */
async function chosen(saved: Omit<SiteSettings, 'texts'>) {
  vi.setSystemTime('2026-01-01T10:00:00Z')
  const fetched = vi.fn(async () =>
    Response.json({ available: true, temperature: -3, type: 'SNOW', time: '2026-01-01T10:00:00Z' } satisfies WeatherResponse))
  vi.stubGlobal('fetch', fetched)
  const { applySite } = await import('./site')
  const { useClothes, useMoves } = await import('./figure')
  const { useWeather } = await import('./weather')
  applySite({ texts: {}, ...saved })
  const Chosen = () => JSON.stringify({ clothes: useClothes(), moves: useMoves(), weather: useWeather()?.type ?? null })
  const rendered = await render(<QueryClientProvider client={new QueryClient()}><Chosen /></QueryClientProvider>)
  unmount = rendered.unmount
  await act(() => vi.advanceTimersByTimeAsync(10))
  return { ...(JSON.parse(rendered.page.textContent) as object), fetches: fetched.mock.calls.length }
}

it('the page uses the saved clothes and movements', async () => {
  const clothes = { body: 'hoodie', neck: 'NONE', eyes: 'sunglasses', head: 'cap', extra: 'parrot' } as const
  const moves = { idle: 'nod', click: 'spin' } as const
  expect(await chosen({ figure: { ...clothes, ...moves } })).toMatchObject({ clothes, moves })
})

it.each([[true, 'SNOW', 1], [false, null, 0]])('the page uses the saved choice for the weather: %s', async (enabled, weather, fetches) => {
  expect(await chosen({ weather: { enabled } })).toMatchObject({ weather, fetches })
})
