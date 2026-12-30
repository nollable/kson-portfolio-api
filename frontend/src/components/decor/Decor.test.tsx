import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { THEMES } from '../../site/theme'
import { click, FakeElement, installFakeDom, render, send } from '../../test/fakeDom'
import indexCss from '../../index.css?raw'
import themesCss from '../../themes.css?raw'
import css from './Decor.css?raw'
import { LEAF_COLORS, PETAL_COLORS } from './fallingArt'
import { FLAMES_LEFT, FLAMES_RIGHT } from './luciaArt'
import { GONE_MS } from './useGift'
import { AGAIN_MS, FIRST_RIDE_MS, NEXT_RIDE_MS } from './useRides'

let unmount = async () => {}
let events: string[]
let reducedMotion: boolean
let teamLeft: number

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers({ now: Date.parse('2026-12-24T11:00:00Z') })
  installFakeDom()
  events = []
  reducedMotion = false
  teamLeft = 500
  Object.assign(window, {
    matchMedia: (query: string) => ({
      matches: reducedMotion && query.includes('reduced-motion'), addEventListener: () => {}, removeEventListener: () => {},
    }),
  })
  // Remsan är 1000 px bred, släden 100 px och paketet 60 px med mitten på 930. fakeDom har ingen layout.
  Object.defineProperty(FakeElement.prototype, 'offsetWidth', {
    configurable: true,
    get(this: FakeElement) { return this.getAttribute('class')?.startsWith('team') ? 100 : 60 },
  })
  Object.assign(FakeElement.prototype, {
    getBoundingClientRect(this: FakeElement) {
      return this.getAttribute('class')?.startsWith('team') ? { left: teamLeft, width: 100 } : { left: 0, width: 1000 }
    },
    clientWidth: 1000,
    offsetLeft: 900,
    showModal(this: FakeElement) { Object.assign(this, { open: true }) },
    close(this: FakeElement) { Object.assign(this, { open: false }) },
  })
})

afterEach(async () => {
  await unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

interface Settings {
  theme?: string | null
  decor?: boolean
  cv?: { updatedAt: string | null; updatedAtEn: string | null }
  language?: 'sv' | 'en'
  hidden?: string[]
  /** Så länge dröjer svaret om vilka CV:n som finns. */
  cvDelay?: number
}

const UPLOADED = '2026-01-01T10:00:00Z'

async function open({ theme = 'christmas', decor = true, cv, language = 'sv', hidden = [], cvDelay = 0 }: Settings = {}) {
  vi.stubGlobal('fetch', async () => {
    if (cvDelay > 0) await new Promise((done) => setTimeout(done, cvDelay))
    return Response.json(cv ?? { updatedAt: UPLOADED, updatedAtEn: UPLOADED })
  })
  vi.doMock('../../api/stats', () => ({ trackClick: (target: string) => events.push(target) }))
  const { applySite } = await import('../../site/site')
  applySite({
    texts: {},
    theme: { mode: theme ? 'FIXED' : 'NEUTRAL', name: theme },
    features: { decor },
    sections: ['hero', 'karta', 'projekt', 'homelab', 'om'].map((id) => ({ id, visible: !hidden.includes(id) })),
  } as Parameters<typeof applySite>[0])
  const i18n = (await import('../../i18n')).default
  await i18n.changeLanguage(language)
  const Decor = (await import('./Decor')).default
  const rendered = await render(<QueryClientProvider client={new QueryClient()}><Decor /></QueryClientProvider>)
  unmount = rendered.unmount
  const { page } = rendered
  const byClass = (name: string) => page.all().find((element) => element.getAttribute('class')?.split(' ').includes(name))
  const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))
  return {
    page,
    byClass,
    wait,
    openGift: async () => {
      await click(byClass('gift')!)
      await wait(10)
    },
    cvLink: () => page.all().find((element) => element.getAttribute('href')?.startsWith('/api/cv')),
  }
}

const setHidden = (hidden: boolean) => act(async () => {
  Object.assign(document, { hidden })
  document.dispatchEvent(new Event('visibilitychange'))
})

describe('the decorations', () => {
  it('are there at Christmas', async () => {
    const { byClass } = await open()
    for (const name of ['snow', 'lights', 'decor-lane']) expect(byClass(name)).toBeDefined()
  })

  it('are gone when the switch is off', async () => {
    expect((await open({ decor: false })).page.all()).toEqual([])
  })

  it('leave the neutral theme alone', async () => {
    expect((await open({ theme: null })).page.all()).toEqual([])
  })
})

describe.each(THEMES)('the decorations in %s', (theme) => {
  const classes = (element: FakeElement) => element.getAttribute('class')?.split(' ') ?? []

  // Reglerna som pausar och stänger av rörelser gäller allt i .snow och .decor-lane, men inget utanför.
  it('stay in the two boxes that can be paused, and pause when the tab is hidden', async () => {
    const { page } = await open({ theme })
    await setHidden(true)
    expect(page.childNodes.length).toBeGreaterThan(0)
    for (const box of page.childNodes) {
      expect(classes(box).some((name) => name === 'snow' || name === 'decor-lane')).toBe(true)
      expect(classes(box)).toContain('is-paused')
    }
  })

  it('go with the same switch', async () => {
    expect((await open({ theme, decor: false })).page.all()).toEqual([])
  })

  it('are hidden from screen readers, except what can be opened', async () => {
    reducedMotion = true
    const { page } = await open({ theme })
    const lane = page.childNodes.filter((box) => classes(box).includes('decor-lane')).flatMap((box) => box.childNodes)
    for (const part of [...page.childNodes.filter((box) => classes(box).includes('snow')), ...lane]) {
      if (part.tagName === 'BUTTON') expect(part.getAttribute('aria-label')).toBeTruthy()
      else expect(part.getAttribute('aria-hidden')).toBe('true')
    }
  })
})

describe('each theme has its own', () => {
  it.each([
    ['lucia', 'candle-glow'], ['new-year', 'firework'], ['winter', 'is-light'], ['spring', 'is-hanging'], ['easter', 'gift'],
    ['midsummer', 'maypole'], ['summer', 'butterfly'], ['autumn', 'snow'], ['halloween', 'bat'],
  ])('%s: %s', async (theme, name) => {
    expect((await open({ theme })).byClass(name)).toBeDefined()
  })
})

it('the candles have two flames that take turns', async () => {
  const { byClass } = await open({ theme: 'lucia' })
  const flame = (name: string) => (byClass(name)?.style as { backgroundImage?: string }).backgroundImage
  expect(flame('frame-a')).toBe(FLAMES_LEFT.image)
  expect(flame('frame-b')).toBe(FLAMES_RIGHT.image)
})

describe('the hare', () => {
  it('hops by after a while, and then about once a minute', async () => {
    const { byClass, wait } = await open({ theme: 'easter' })
    expect(byClass('hare')).toBeUndefined()
    await wait(FIRST_RIDE_MS)
    await send('animationend', byClass('hare')!)
    expect(byClass('hare')).toBeUndefined()
    await wait(NEXT_RIDE_MS)
    expect(byClass('hare')).toBeDefined()
  })

  it('sits still with reduced motion', async () => {
    reducedMotion = true
    const { byClass } = await open({ theme: 'easter' })
    expect(byClass('hare')?.getAttribute('class')).toBe('hare is-parked')
  })
})

describe.each([
  ['easter', 'fun:egg', 'Öppna påskägget', 'Open the Easter egg'],
  ['halloween', 'fun:pumpkin', 'Öppna pumpan', 'Open the pumpkin'],
])('the hiding place in %s', (theme, event, sv, en) => {
  it('opens the small CV, and closes again', async () => {
    const { byClass, openGift, cvLink } = await open({ theme })
    expect(byClass('mini-cv')).toBeUndefined()
    expect(byClass('gift')?.tagName).toBe('BUTTON')
    await openGift()
    expect(byClass('mini-cv')).toMatchObject({ open: true })
    expect(byClass('gift')?.getAttribute('class')).toBe('gift is-open')
    expect(cvLink()?.getAttribute('href')).toBe('/api/cv?lang=sv')
    expect(events).toEqual([event])
    await click(byClass('mini-cv-close')!)
    expect(byClass('mini-cv')).toMatchObject({ open: false })
    expect(byClass('gift')?.getAttribute('class')).toBe('gift')
  })

  it.each([['sv', sv], ['en', en]] as const)('has a name for screen readers: %s', async (language, name) => {
    expect((await open({ theme, language })).byClass('gift')?.getAttribute('aria-label')).toBe(name)
  })
})

describe('the sleigh', () => {
  it('goes by after a while, and then about once a minute', async () => {
    const { byClass, wait } = await open()
    expect(byClass('team')).toBeUndefined()
    await wait(FIRST_RIDE_MS)
    await send('animationend', byClass('team')!)
    expect(byClass('team')).toBeUndefined()
    await wait(NEXT_RIDE_MS - 1)
    expect(byClass('team')).toBeUndefined()
    await wait(1)
    expect(byClass('team')).toBeDefined()
  })

  it('waits while the tab is hidden', async () => {
    const { byClass, wait } = await open()
    await setHidden(true)
    await wait(NEXT_RIDE_MS)
    expect(byClass('team')).toBeUndefined()
    expect(byClass('decor-lane')?.getAttribute('class')).toContain('is-paused')
    expect(byClass('snow')?.getAttribute('class')).toContain('is-paused')
    await setHidden(false)
    await wait(FIRST_RIDE_MS)
    expect(byClass('team')).toBeDefined()
  })

  it('leaves a present also when nobody clicks', async () => {
    const { byClass, wait } = await open()
    expect(byClass('gift')).toBeUndefined()
    await wait(FIRST_RIDE_MS)
    await send('animationend', byClass('team')!)
    expect(byClass('gift')).toBeDefined()
  })

  it('drops a new present under the sack when it is clicked', async () => {
    const { byClass, wait } = await open()
    await wait(FIRST_RIDE_MS)
    const waiting = byClass('gift')
    await click(byClass('team')!)
    expect(byClass('gift')).not.toBe(waiting)
    expect((byClass('gift')!.style as { left?: string }).left).toBe('51.7%')
    expect(events).toEqual(['fun:sleigh'])
  })
})

describe('the present', () => {
  it.each([[-80, '10%'], [980, '90%']])('stays inside the edge when the sleigh is at %i px', async (left, place) => {
    const { byClass, wait } = await open()
    await wait(FIRST_RIDE_MS)
    teamLeft = left
    await click(byClass('team')!)
    expect((byClass('gift')!.style as { left?: string }).left).toBe(place)
  })

  it('falls when the sack is above its place, and only waits once', async () => {
    const { byClass, wait } = await open()
    const set = vi.fn<(name: string, value: string) => void>()
    Object.assign(byClass('decor-lane')!.style, { setProperty: set })
    const waits = () => set.mock.calls.filter(([name]) => name === '--wait').map(([, value]) => parseFloat(value))
    await wait(FIRST_RIDE_MS)
    const ride = parseFloat(set.mock.calls.find(([name]) => name === '--ride')![1])
    expect(waits()).toHaveLength(1)
    // Så långt har släden åkt då: från helt utanför till vänster till helt utanför till höger.
    const teamAt = (waits()[0] / ride) * (1000 + 100) - 100
    expect(teamAt + 100 * 0.17).toBeCloseTo(930)

    await send('animationend', byClass('team')!)
    await wait(NEXT_RIDE_MS)
    expect(byClass('team')).toBeDefined()
    expect(waits()).toHaveLength(1)
  })

  it('is hidden until then', () => {
    expect(css).toMatch(/animation: gift-appear 1ms var\(--wait, 0s\) both;/)
    expect(css).toMatch(/animation: gift-fall 0\.5s steps\(8\) var\(--wait, 0s\) both;/)
    expect(css).toMatch(/@keyframes gift-appear \{\s*from \{ visibility: hidden; \}/)
  })

  it.each([['sv', 'Öppna paketet'], ['en', 'Open the present']] as const)('has a name for screen readers: %s', async (language, name) => {
    reducedMotion = true
    const { byClass } = await open({ language })
    expect(byClass('gift')?.getAttribute('aria-label')).toBe(name)
  })
})

describe('the loop', () => {
  /** Första turen är klar och paketet ligger framme. */
  async function withGift() {
    const page = await open()
    const { byClass, wait } = page
    const endRide = () => send('animationend', byClass('team')!)
    await wait(FIRST_RIDE_MS)
    await endRide()
    return {
      ...page,
      endRide,
      isLeaving: () => byClass('gift')?.getAttribute('class')?.includes('is-leaving'),
      /** Webbläsaren flyttar fokus till rutan när den öppnas, och tillbaka när den stängs. */
      openWith: async (detail: number) => {
        await send('click', byClass('gift')!, { detail })
        await send('focusout', byClass('gift')!)
      },
      closeCv: async () => {
        await click(byClass('mini-cv-close')!)
        await send('focusin', byClass('gift')!)
      },
      fade: () => send('animationend', byClass('gift')!),
    }
  }

  it('leaves the present when nobody opens it, and goes by again', async () => {
    const { byClass, wait } = await withGift()
    const gift = byClass('gift')
    await wait(NEXT_RIDE_MS)
    expect(byClass('team')).toBeDefined()
    expect(byClass('gift')).toBe(gift)
  })

  it('takes away an opened present, and starts over with a new one', async () => {
    const { byClass, wait, openWith, closeCv, isLeaving, fade, endRide } = await withGift()
    const first = byClass('gift')
    await openWith(1)
    await closeCv()
    await wait(GONE_MS - 1)
    expect(isLeaving()).toBe(false)
    await wait(1)
    expect(isLeaving()).toBe(true)
    await fade()
    expect(byClass('gift')).toBeUndefined()

    await wait(AGAIN_MS - 1)
    expect(byClass('team')).toBeUndefined()
    await wait(1)
    expect(byClass('team')).toBeDefined()
    expect(byClass('gift')).toBeDefined()
    expect(byClass('gift')).not.toBe(first)

    // Det nya ligger kvar tills någon öppnar det, med den vanliga väntan till nästa tur.
    await endRide()
    await wait(NEXT_RIDE_MS - 1)
    expect(byClass('team')).toBeUndefined()
    expect(byClass('gift')).toBeDefined()
  })

  it('works out again when the new present falls', async () => {
    const { byClass, wait, openWith, closeCv, fade } = await withGift()
    const set = vi.fn<(name: string, value: string) => void>()
    Object.assign(byClass('decor-lane')!.style, { setProperty: set })
    await openWith(1)
    await closeCv()
    await wait(GONE_MS)
    await fade()
    await wait(AGAIN_MS)
    expect(set.mock.calls.map(([name]) => name)).toEqual(['--ride', '--wait'])
  })

  it('keeps the present, and the sleigh away, while the CV is open', async () => {
    const { byClass, wait, openWith, isLeaving } = await withGift()
    await openWith(1)
    await wait(NEXT_RIDE_MS * 2)
    expect(isLeaving()).toBe(false)
    expect(byClass('team')).toBeUndefined()
  })

  it('keeps the present while the keyboard is on it', async () => {
    const { byClass, wait, openWith, closeCv, isLeaving } = await withGift()
    await openWith(0)
    await closeCv()
    await wait(NEXT_RIDE_MS)
    expect(isLeaving()).toBe(false)
    await send('focusout', byClass('gift')!)
    await wait(GONE_MS)
    expect(isLeaving()).toBe(true)
  })

  it('keeps the present when the keyboard comes back to it', async () => {
    const { byClass, wait, openWith, closeCv, isLeaving } = await withGift()
    await openWith(1)
    await closeCv()
    await send('keyup', byClass('gift')!, { key: 'Tab' })
    await wait(GONE_MS)
    expect(isLeaving()).toBe(false)
  })

  it('takes away the present also when the CV was closed with Escape after a click', async () => {
    const { byClass, wait, openWith, closeCv, isLeaving } = await withGift()
    await openWith(1)
    await closeCv()
    await send('keyup', byClass('gift')!, { key: 'Escape' })
    await wait(GONE_MS)
    expect(isLeaving()).toBe(true)
  })

  it('keeps the present when the window loses focus but the keyboard is still on it', async () => {
    const { byClass, wait, openWith, closeCv, isLeaving } = await withGift()
    await openWith(0)
    await closeCv()
    Object.assign(document, { activeElement: byClass('gift') })
    await send('focusout', byClass('gift')!)
    await wait(GONE_MS)
    expect(isLeaving()).toBe(false)
  })

  it('waits while the tab is hidden', async () => {
    const { wait, openWith, closeCv, isLeaving } = await withGift()
    await openWith(1)
    await closeCv()
    await setHidden(true)
    await wait(GONE_MS * 2)
    expect(isLeaving()).toBe(false)
  })

  // Släden och paketet ligger bredvid varandra. Med samma key blir släden kvar utanför kanten.
  it('leaves no sleigh behind when it has been clicked', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { byClass, wait, endRide } = await withGift()
    for (let i = 0; i < 2; i++) {
      await wait(NEXT_RIDE_MS)
      await click(byClass('team')!)
      await click(byClass('team')!)
      await endRide()
      expect(byClass('team')).toBeUndefined()
    }
    expect(error).not.toHaveBeenCalled()
    error.mockRestore()
  })
})

it('everything that moves stops when paused', () => {
  expect(css).toMatch(/\.snow\.is-paused \*,\s*\.decor-lane\.is-paused \* \{\s*animation-play-state: paused;/)
})

describe('with reduced motion', () => {
  beforeEach(() => { reducedMotion = true })

  it('the sleigh is parked and the present is there at once', async () => {
    const { byClass, wait } = await open()
    expect(byClass('team')?.getAttribute('class')).toBe('team is-parked')
    const gift = byClass('gift')
    expect(gift).toBeDefined()
    await wait(NEXT_RIDE_MS * 2)
    expect(byClass('gift')).toBe(gift)
  })

  it('the present stays also after it has been opened', async () => {
    const { byClass, wait, openGift } = await open()
    const gift = byClass('gift')
    await openGift()
    await click(byClass('mini-cv-close')!)
    await wait(GONE_MS * 2)
    expect(byClass('gift')).toBe(gift)
    expect(gift?.getAttribute('class')).toBe('gift')
  })

  it('nothing is animated', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.snow \*,\s*\.decor-lane \* \{\s*animation: none !important;/)
  })
})

describe('the small CV', () => {
  beforeEach(() => { reducedMotion = true })

  it('opens from the present with what is already on the page', async () => {
    const { page, byClass, openGift } = await open()
    expect(byClass('mini-cv')).toBeUndefined()
    expect(byClass('gift')?.tagName).toBe('BUTTON')
    await openGift()
    expect(byClass('mini-cv')).toMatchObject({ open: true })
    for (const text of ['Andreas Karlsson', 'Öppen för jobb', 'Java · C#/.NET · React', 'C#/.NET, homelab och kson.nu']) {
      expect(page.textContent).toContain(text)
    }
    expect(events).toEqual(['fun:gift'])
  })

  it('closes and can be opened again', async () => {
    const { byClass, openGift } = await open()
    await openGift()
    await click(byClass('mini-cv-close')!)
    expect(byClass('mini-cv')).toMatchObject({ open: false })
    await openGift()
    expect(byClass('mini-cv')).toMatchObject({ open: true })
  })

  // Vid Esc stänger webbläsaren rutan själv och skickar close.
  it('closes the present on Escape, and can be opened again', async () => {
    const { byClass, openGift } = await open()
    await openGift()
    expect(byClass('gift')?.getAttribute('class')).toBe('gift is-open')
    Object.assign(byClass('mini-cv')!, { open: false })
    await send('close', byClass('mini-cv')!)
    expect(byClass('gift')?.getAttribute('class')).toBe('gift')
    await openGift()
    expect(byClass('mini-cv')).toMatchObject({ open: true })
  })

  it.each(['sv', 'en'] as const)('links to the CV in the language of the page: %s', async (language) => {
    const { cvLink, openGift } = await open({ language })
    await openGift()
    expect(cvLink()?.getAttribute('href')).toBe(`/api/cv?lang=${language}`)
    expect(cvLink()?.textContent).toBe(language === 'sv' ? 'Öppna hela CV:t' : 'Open the full CV')
  })

  it('says so when the CV only exists in the other language', async () => {
    const { cvLink, openGift } = await open({ cv: { updatedAt: null, updatedAtEn: UPLOADED } })
    await openGift()
    expect(cvLink()?.getAttribute('href')).toBe('/api/cv?lang=en')
    expect(cvLink()?.textContent).toBe('Öppna hela CV:t (Engelska)')
  })

  it('says that the CV is loading, and not that it is missing, until the answer comes', async () => {
    const { page, cvLink, openGift, wait } = await open({ hidden: ['om'], cvDelay: 3000 })
    await openGift()
    expect(page.textContent).toContain('Hämtar CV:t …')
    expect(page.textContent).not.toContain('Hela CV:t går inte att visa just nu.')
    expect(cvLink()).toBeUndefined()
    await wait(3000)
    expect(page.textContent).not.toContain('Hämtar CV:t …')
    expect(cvLink()).toBeDefined()
  })

  it('points to the contact card when no CV is uploaded', async () => {
    const { page, cvLink, openGift } = await open({ cv: { updatedAt: null, updatedAtEn: null } })
    await openGift()
    expect(cvLink()).toBeUndefined()
    expect(page.textContent).toContain('Hela CV:t går inte att visa just nu.')
    expect(page.find((element) => element.getAttribute('href') === '#kontakt').textContent).toBe('Kontakt')
  })

  it('has no link to a contact card that is hidden', async () => {
    const { page, openGift } = await open({ cv: { updatedAt: null, updatedAtEn: null }, hidden: ['om'] })
    await openGift()
    expect(page.all().filter((element) => element.tagName === 'A')).toEqual([])
  })
})

describe('what falls', () => {
  it('lies behind the page and never takes a click', () => {
    const rule = /\.snow \{([^}]*)\}/.exec(css)?.[1]
    expect(rule).toContain('z-index: -1;')
    expect(rule).toContain('pointer-events: none;')
  })

  it.each([
    ['christmas', ['#ffffff']],
    ['winter', ['#ffffff']],
    ['spring', PETAL_COLORS.flatMap((colors) => Object.values(colors))],
    ['autumn', LEAF_COLORS.flatMap((colors) => Object.values(colors))],
  ])('is so faint in %s that text on top of it keeps the contrast 4.5:1', (name, colors) => {
    const theme = new RegExp(`\\[data-theme='${name}'\\] \\{([^}]*)\\}`).exec(themesCss)![1] + indexCss
    const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    const colour = (variable: string) => rgb(new RegExp(`--${variable}: (#[0-9a-f]{6});`).exec(theme)![1])
    const opacity = Number(/\.snow-far,\s*\.snow-near \{[^}]*opacity: ([\d.]+);/.exec(css)![1])
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((part) => (part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    for (const color of colors) {
      const flake = luminance(colour('bg').map((part, i) => part + (rgb(color)[i] - part) * opacity))
      for (const text of ['text-2', 'text-3', 'muted', 'accent', 'ok', 'warn']) {
        expect((luminance(colour(text)) + 0.05) / (flake + 0.05), text).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
