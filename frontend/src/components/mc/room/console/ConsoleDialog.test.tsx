import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type FakeElement, installFakeDom, render } from '../../../../test/fakeDom'

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  installFakeDom()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const frames = (page: FakeElement) => page.all().filter(({ tagName }) => tagName === 'IFRAME').map((frame) => frame.getAttribute('src'))

async function show(shown: 'console' | 'hojdhopp' | null) {
  await import('../../../../i18n/mc')
  const ConsoleDialog = (await import('./ConsoleDialog')).default
  const onChoose = vi.fn()
  return { onChoose, ...(await render(<ConsoleDialog shown={shown} onChoose={onChoose} onClose={() => {}} />)) }
}

describe('the console', () => {
  it('starts up, and then shows its three games', async () => {
    const { page, unmount } = await show('console')
    const games = () => page.all().map((element) => element.getAttribute('data-target')).filter(Boolean)
    expect(games()).toEqual([])
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(games()).toEqual(['hojdhopp', 'kontrollforlust', 'luftslangen'])
    await unmount()
  })

  it('loads Hojdhopp only when it is chosen', async () => {
    const menu = await show('console')
    await act(async () => { vi.advanceTimersByTime(2000) })
    expect(frames(menu.page)).toEqual([])
    await menu.unmount()
    const game = await show('hojdhopp')
    expect(frames(game.page)).toEqual(['/spel/hojdhopp.html'])
    await game.unmount()
  })
})
