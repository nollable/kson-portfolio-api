import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import sv from '../i18n/locales/sv.json'

const STANDARD = sv.hero.title
const HOME = { pathname: '/', search: '' }
const PREVIEW = { pathname: '/', search: '?preview=1' }
const published = { texts: { 'hero.title': { sv: 'Publicerad', en: 'Published' } } }
const draft = { settings: { texts: { 'hero.title': { sv: 'Utkast', en: '' } } }, hasDraft: true, version: 1, updatedAt: null }

const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body)))
const beacon = vi.fn(() => true)

/** Svarar aldrig, men avbryts som en riktig fetch. */
const hangs = (init?: RequestInit) =>
  new Promise<Response>((_, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted'))))

function backend(answers: Record<string, (init?: RequestInit) => Promise<Response>>) {
  const mock = vi.fn((path: string, init?: RequestInit) => answers[path]?.(init) ?? Promise.reject(new Error('down')))
  vi.stubGlobal('fetch', mock)
  return mock
}

/** Allt på nytt, som när sidan laddas om. */
async function load(location: typeof HOME) {
  const site = await import('./site')
  await site.loadSite(location)
  const i18n = (await import('../i18n')).default
  return { ...site, title: (lng: 'sv' | 'en') => i18n.getFixedT(lng)('hero.title') }
}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  beacon.mockClear()
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  vi.stubGlobal('window', { location: HOME })
  vi.stubGlobal('navigator', { sendBeacon: beacon })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('loadSite', () => {
  it('uses the published texts', async () => {
    backend({ '/api/site': () => json(published) })
    const { title, isPreview } = await load(HOME)
    expect(title('sv')).toBe('Publicerad')
    expect(title('en')).toBe('Published')
    expect(isPreview()).toBe(false)
  })

  it('never asks for the draft without ?preview=1', async () => {
    const fetchMock = backend({ '/api/site': () => json(published) })
    await load(HOME)
    expect(fetchMock.mock.calls.map(([path]) => path)).toEqual(['/api/site'])
  })

  it('shows the standard texts when the backend is down', async () => {
    backend({})
    expect((await load(HOME)).title('sv')).toBe(STANDARD)
  })

  it('shows the standard texts when the answer is not the settings', async () => {
    backend({ '/api/site': () => Promise.resolve(new Response('<html>')) })
    expect((await load(HOME)).title('sv')).toBe(STANDARD)
  })

  it('waits at most 800 ms and then shows the standard texts', async () => {
    backend({ '/api/site': hangs })
    const { loadSite } = await import('./site')
    let done = false
    void loadSite(HOME).then(() => { done = true })
    await vi.advanceTimersByTimeAsync(799)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(done).toBe(true)
  })

  it('shows the draft in the preview, with the standard text where a language is empty', async () => {
    backend({ '/api/site': () => json(published), '/api/admin/site': () => json(draft) })
    const { title, isPreview } = await load(PREVIEW)
    expect(title('sv')).toBe('Utkast')
    expect(title('en')).not.toBe('Published')
    expect(isPreview()).toBe(true)
  })

  it('shows the published page in the preview when not signed in', async () => {
    backend({ '/api/site': () => json(published), '/api/admin/site': () => Promise.resolve(new Response(null, { status: 302 })) })
    const { title, isPreview } = await load(PREVIEW)
    expect(title('sv')).toBe('Publicerad')
    expect(isPreview()).toBe(false)
  })
})

describe('applySite', () => {
  it('goes back to the standard text when a change is removed', async () => {
    backend({ '/api/site': () => json(published) })
    const { applySite, title } = await load(HOME)
    applySite({ texts: {} })
    expect(title('sv')).toBe(STANDARD)
  })
})

describe('statistics', () => {
  it('sends nothing from the preview', async () => {
    backend({ '/api/site': () => json(published), '/api/admin/site': () => json(draft) })
    await load(PREVIEW)
    const { trackClick, trackPageView, trackSection } = await import('../api/stats')
    trackPageView('page:home')
    trackClick('hero:github')
    trackSection('om')
    expect(beacon).not.toHaveBeenCalled()
  })

  it('still counts the published page', async () => {
    backend({ '/api/site': () => json(published) })
    await load(HOME)
    const { trackPageView } = await import('../api/stats')
    trackPageView('page:home')
    expect(beacon).toHaveBeenCalledOnce()
  })
})
