import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Weather, WeatherType } from '../../api/types'
import indexCss from '../../index.css?raw'
import { type FakeElement, installFakeDom, render } from '../../test/fakeDom'
import css from './Scene.css?raw'

let observed: unknown[]
let intersect: (visible: boolean) => Promise<void>

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers({ now: Date.parse('2026-12-21T11:00:00Z') })
  installFakeDom()
  observed = []
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      intersect = (isIntersecting) => act(async () => callback([{ isIntersecting }]))
    }
    observe(element: unknown) { observed.push(element) }
    disconnect() { observed = [] }
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

async function open(type?: WeatherType) {
  const Scene = (await import('./Scene')).default
  const weather: Weather | null = type ? { type, temperature: 4, time: '2026-12-21T11:00:00Z' } : null
  const { page, unmount } = await render(<Scene weather={weather} />)
  const scene = page.childNodes[0]
  const classOf = (element: FakeElement) => element.getAttribute('class')
  return { scene, unmount, look: () => classOf(scene), sky: () => scene.childNodes.map(classOf) }
}

describe('the scene', () => {
  it('has a layer for each part of the weather', async () => {
    const { look, sky, unmount } = await open('SLEET')
    expect(look()).toBe('scene scene-day')
    expect(sky()).toEqual(['scene-clouds', 'scene-rain', 'scene-snow'])
    await unmount()
  })

  it('follows the sun while the page is open', async () => {
    const { look, sky, unmount } = await open()
    await act(() => vi.advanceTimersByTimeAsync(3 * 60 * 60_000 + 10 * 60_000))
    expect(look()).toBe('scene scene-twilight')
    await act(() => vi.advanceTimersByTimeAsync(2 * 60 * 60_000))
    expect(look()).toBe('scene scene-night')
    expect(sky()).toEqual([])
    await unmount()
  })

  it('pauses while it is outside the window', async () => {
    const { scene, look, unmount } = await open('RAIN')
    expect(observed).toEqual([scene])
    await intersect(false)
    expect(look()).toBe('scene scene-day is-paused')
    await intersect(true)
    expect(look()).toBe('scene scene-day')
    await unmount()
    expect(observed).toEqual([])
  })

  it('pauses in a hidden tab', async () => {
    const { look, unmount } = await open('RAIN')
    const setHidden = (hidden: boolean) => act(async () => {
      Object.assign(document, { hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await setHidden(true)
    expect(look()).toBe('scene scene-day is-paused')
    await setHidden(false)
    expect(look()).toBe('scene scene-day')
    await unmount()
  })
})

describe('the CSS of the scene', () => {
  it('has a rule for every light and every kind of weather', () => {
    for (const name of ['day', 'twilight', 'night', 'stars', 'clouds', 'rain', 'snow']) expect(css).toContain(`.scene-${name} {`)
  })

  it('stops every layer when paused', () => {
    expect(css).toMatch(/\.scene\.is-paused i \{\s*animation-play-state: paused;/)
  })

  it('stands still for those who prefer reduced motion', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.scene i \{\s*animation: none !important;/)
  })

  // Rutan ligger under bubblan och bubblan är täckande, så texten har samma bakgrund i alla lägen.
  it('never lies on top of the speech bubble', () => {
    expect(css).not.toContain('z-index')
    const bubble = /\.contact-bubble \{([^}]*)\}/.exec(indexCss)?.[1]
    expect(bubble).toContain('position: relative;')
    expect(bubble).toContain('background: var(--text);')
    expect(bubble).toContain('color: var(--bg);')
  })
})
