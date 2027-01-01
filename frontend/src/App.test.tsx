import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import sv from './i18n/locales/sv.json'
import { answerIn, askedIn, click, FakeElement, installFakeDom, render, send } from './test/fakeDom'

// Bara ramen med genvägarna och spärren provas här.
vi.mock('./components/layout/Header', () => ({ default: () => <header /> }))
vi.mock('./components/layout/Footer', () => ({ default: () => <footer /> }))
vi.mock('./components/layout/PreviewBar', () => ({ default: () => null }))
vi.mock('./components/terminal/Terminal', () => ({ default: () => null }))
vi.mock('./hooks/useCanonical', () => ({ useCanonical: () => {} }))
vi.mock('./hooks/useRefCodeCleanup', () => ({ useRefCodeCleanup: () => {} }))
vi.mock('react-router', async (original) => ({
  ...(await original<typeof import('react-router')>()),
  ScrollRestoration: () => null,
}))

let dom: ReturnType<typeof installFakeDom>
let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  dom = installFakeDom()
})

afterEach(async () => {
  await unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

/** App med startsidans rubrik på /, och ett formulär som är ändrat eller inte på /form. */
async function open(path: string, dirty = false) {
  const { createMemoryRouter, Link, RouterProvider } = await import('react-router')
  const App = (await import('./App')).default
  const Hero = (await import('./components/home/Hero')).default
  const { useUnsavedChanges } = await import('./hooks/useUnsavedChanges')
  function Form() {
    useUnsavedChanges(dirty)
    return <Link to="/">Hem</Link>
  }
  const children = [{ path: '/', element: <Hero /> }, { path: '/form', element: <Form /> }, { path: '*', element: <p>Annan sida</p> }]
  const router = createMemoryRouter([{ element: <App />, children }], { initialEntries: [path] })
  const rendered = await render(<RouterProvider router={router} />)
  unmount = rendered.unmount
  return { page: rendered.page, router, path: () => router.state.location.pathname }
}

const type = async (target: FakeElement) => {
  for (const key of 'admin') await send('keydown', target, { key })
}

/** Sidan tonar ner innan admin laddas. */
const faded = () => vi.advanceTimersByTime(250)
const isFading = () => dom.document.documentElement.hasAttribute('data-leaving')

describe('the shortcuts to admin', () => {
  it('opens admin when the word is typed on the page', async () => {
    await open('/')
    await type(dom.document.documentElement)
    expect(isFading()).toBe(true)
    expect(dom.location.assign).not.toHaveBeenCalled()
    faded()
    expect(dom.location.assign.mock.calls).toEqual([['/admin']])
  })

  it.each(['input', 'textarea', 'select'])('does nothing when the word is typed in a field (%s)', async (name) => {
    await open('/')
    await type(new FakeElement(name))
    faded()
    expect(dom.location.assign).not.toHaveBeenCalled()
  })

  it('does nothing when the word is typed in an editable text', async () => {
    await open('/')
    await type(Object.assign(new FakeElement('div'), { isContentEditable: true }))
    faded()
    expect(dom.location.assign).not.toHaveBeenCalled()
  })

  it('opens admin when the dot in the title is clicked, but not the rest of it', async () => {
    const { page } = await open('/')
    await click(page.find((element) => element.tagName === 'H1'))
    faded()
    expect(dom.location.assign).not.toHaveBeenCalled()
    await click(page.find((element) => element.hasAttribute('data-admin-dot')))
    faded()
    expect(dom.location.assign.mock.calls).toEqual([['/admin']])
  })

  it('loads admin once, also when the shortcut is used again while the page fades', async () => {
    await open('/')
    await type(dom.document.documentElement)
    await type(dom.document.documentElement)
    faded()
    expect(dom.location.assign).toHaveBeenCalledOnce()
  })

  it('shows the page again when one comes back to it', async () => {
    await open('/')
    await type(dom.document.documentElement)
    dom.window.dispatchEvent(new Event('pageshow'))
    expect(isFading()).toBe(false)
  })

  it('goes at once, without the fade, for the one who has asked for less motion', async () => {
    await open('/')
    dom.window.matchMedia = () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })
    await type(dom.document.documentElement)
    expect(isFading()).toBe(false)
    expect(dom.location.assign.mock.calls).toEqual([['/admin']])
  })

  it('does not fade when the browser will ask about unsaved text, so that the page is there if the answer is no', async () => {
    await open('/form', true)
    await type(dom.document.documentElement)
    expect(isFading()).toBe(false)
    expect(dom.location.assign).toHaveBeenCalledOnce()
  })
})

describe('the decorations', () => {
  const hasDecor = (page: FakeElement) => page.all().some((element) => element.getAttribute('class')?.includes('decor-lane'))

  async function openThemed(path: string) {
    const { setTheme } = await import('./site/theme')
    setTheme({ mode: 'FIXED', name: 'summer' })
    return open(path)
  }

  it.each(['/', '/form', '/no-such-page'])('are on every page for visitors: %s', async (path) => {
    expect(hasDecor((await openThemed(path)).page)).toBe(true)
  })

  it('are not in admin', async () => {
    expect(hasDecor((await openThemed('/admin/form')).page)).toBe(false)
  })

  it('follow along to the next page', async () => {
    const { page, router } = await openThemed('/admin/form')
    await act(() => router.navigate('/form'))
    expect(hasDecor(page)).toBe(true)
  })
})

describe('the menu and the footer of the site', () => {
  const frame = (page: FakeElement) => page.all().map((element) => element.tagName).filter((name) => name === 'HEADER' || name === 'FOOTER')

  it('are on the pages for visitors, but not in admin, which has its own', async () => {
    const { page, router } = await open('/form')
    expect(frame(page)).toEqual(['HEADER', 'FOOTER'])
    await act(() => router.navigate('/admin/form'))
    expect(frame(page)).toEqual([])
  })
})

describe('a link away from a form', () => {
  const link = (page: FakeElement) => page.find((element) => element.tagName === 'A')

  it('asks when the form is changed, and stays when the answer is no', async () => {
    const { page, path } = await open('/form', true)
    await click(link(page))
    expect(askedIn(page)).toBe(sv.common.unsaved)
    expect(path()).toBe('/form')
    await answerIn(page, sv.common.stay)
    expect(askedIn(page)).toBeNull()
    expect(path()).toBe('/form')
    await click(link(page))
    expect(askedIn(page)).toBe(sv.common.unsaved)
  })

  it('goes on when the answer is yes', async () => {
    const { page, path } = await open('/form', true)
    await click(link(page))
    await answerIn(page, sv.common.leave)
    expect(askedIn(page)).toBeNull()
    expect(path()).toBe('/')
  })

  it('stays when the question is closed with Escape', async () => {
    const { page, path } = await open('/form', true)
    await click(link(page))
    const dialog = page.find((element) => element.getAttribute('role') === 'alertdialog')
    // Webbläsaren stänger rutan själv och säger till efteråt.
    dialog.close()
    await act(async () => { dialog.dispatchEvent(new Event('close')) })
    expect(path()).toBe('/form')
    await click(link(page))
    expect(askedIn(page)).toBe(sv.common.unsaved)
  })

  it('uses the answer once when one tries to leave again while the question is open', async () => {
    const { page, router, path } = await open('/form', true)
    await click(link(page))
    await act(async () => { void router.navigate('/') })
    expect(path()).toBe('/form')
    await answerIn(page, sv.common.leave)
    expect(path()).toBe('/')
    expect(askedIn(page)).toBeNull()
  })

  it('asks nothing when the form is not changed', async () => {
    const { page, path } = await open('/form')
    await click(link(page))
    expect(askedIn(page)).toBeNull()
    expect(path()).toBe('/')
  })
})
