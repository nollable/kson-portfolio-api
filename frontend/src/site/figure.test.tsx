import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Theme } from '../api/types'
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

const christmas = { head: 'santa', body: 'christmas-sweater' }

it.each([
  ['halloween', { head: 'witch-hat' }], ['christmas', christmas], ['midsummer', { head: 'midsummer-wreath' }], ['lucia', {}],
])('the figure is dressed for %s', async (name, clothes) => {
  expect((await wearing({ mode: 'FIXED', name })).outfit()).toEqual(clothes)
})

it('the figure changes clothes when the date changes the theme', async () => {
  const { outfit } = await wearing({ mode: 'AUTO', name: null })
  expect(outfit()).toEqual({})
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
