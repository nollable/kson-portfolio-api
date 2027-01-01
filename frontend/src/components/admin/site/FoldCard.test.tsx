import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteSettings } from '../../../api/types'
import admin from '../../../i18n/locales/admin.sv.json'
import { click, type FakeElement, installFakeDom, render, send } from '../../../test/fakeDom'
import type { LoadedDraft } from './siteForm'

const { fold } = admin.site
let dom: ReturnType<typeof installFakeDom>
let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  dom = installFakeDom()
  vi.stubGlobal('navigator', { userAgent: '' })
})

afterEach(async () => {
  await unmount()
  vi.unstubAllGlobals()
})

/** Adminsidan med de här inställningarna i utkastet. */
async function open(settings: SiteSettings, published: SiteSettings = { texts: {} }) {
  const saved = { settings, hasDraft: true, version: 1, updatedAt: null }
  vi.stubGlobal('fetch', async (path: string) => {
    if (path === '/api/site') return Response.json(published)
    if (path.startsWith('/api/admin/site/publish')) return Response.json({ ...saved, hasDraft: false, version: 2 })
    return path === '/api/weather' ? Response.json({ available: false }) : Response.json([])
  })
  const { MemoryRouter } = await import('react-router')
  const AdminSitePage = (await import('../../../pages/AdminSitePage')).default
  const client = new QueryClient()
  const loaded: LoadedDraft = { draft: saved, form: 0 }
  client.setQueryData(['admin-site'], loaded)
  const rendered = await render(<QueryClientProvider client={client}><MemoryRouter><AdminSitePage /></MemoryRouter></QueryClientProvider>)
  unmount = rendered.unmount
  const { page } = rendered

  const card = (title: string) => {
    const header = page.find((element) => element.getAttribute('class') === 'site-fold' && element.textContent === title)
    const body = page.find((element) => element.getAttribute('id') === header.getAttribute('aria-controls'))
    const described = (part: string) => header.getAttribute('aria-describedby')?.split(' ').find((id) => id.endsWith(`-${part}`))
    return {
      toggle: () => click(header),
      isOpen: () => header.getAttribute('aria-expanded') === 'true' && (body.parentNode?.getAttribute('class') ?? '').split(' ').includes('is-open'),
      isInert: () => body.hasAttribute('inert'),
      /** Det som läses upp ihop med rubriken. */
      status: () => {
        const id = described('status')
        return id === undefined ? '' : page.find((element) => element.getAttribute('id') === id).textContent
      },
      summary: () => page.find((element) => element.getAttribute('id') === described('summary')).textContent,
      field: (index = 0) => body.all().filter((element) => ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName))[index],
    }
  }
  const save = () => page.find((element) => element.textContent === admin.site.save)
  return { page, card, save }
}

async function write(field: FakeElement, value: string) {
  Object.assign(field, { value })
  await send(field.tagName === 'SELECT' ? 'change' : 'input', field)
}

const { situation, theme, figure, sections, groups, lists } = admin.site

describe('the figure on the admin page', () => {
  it('follows the theme, the clothes and the lines in the form before anything is saved', async () => {
    const { page, card } = await open({ texts: {}, theme: { mode: 'NEUTRAL', name: null } })
    const stage = page.find((element) => element.getAttribute('class') === 'site-preview-stage')
    const wears = (name: string) => stage.all().some((element) => element.tagName === 'IMG' && element.getAttribute('src')?.includes(name))
    const says = () => stage.find((element) => element.getAttribute('class') === 'contact-bubble').textContent
    expect(stage.hasAttribute('data-theme')).toBe(false)
    expect(wears('head-')).toBe(false)

    const colours = card(theme.title)
    await write(colours.field(0), 'FIXED')
    await write(colours.field(1), 'midsummer')
    expect(stage.getAttribute('data-theme')).toBe('midsummer')
    expect(wears('head-midsummer-wreath')).toBe(true)

    // Fälten i kortet: två rörelser, tillbehör, huvud, ögon, hals och kropp.
    await write(card(figure.title).field(3), 'cap')
    expect(wears('head-cap')).toBe(true)
    expect(wears('head-midsummer-wreath')).toBe(false)

    await write(card(lists.lines).field(0), 'En ny replik')
    expect(says()).toBe('En ny replik')
  })
})

describe('the weather that is off on the published page', () => {
  const off: SiteSettings = { texts: {}, weather: { enabled: false } }
  const on: SiteSettings = { texts: {}, weather: { enabled: true } }
  const says = (page: FakeElement) => page.textContent.includes(figure.weatherWaits)

  it('is said to wait for the publishing when it is turned on, before and after it is saved', async () => {
    const { page, card } = await open(off, off)
    expect(says(page)).toBe(false)
    const weather = card(figure.title).field(7)
    Object.assign(weather, { checked: true })
    await send('click', weather)
    await vi.waitFor(() => expect(says(page)).toBe(true))
    await unmount()
    const again = await open(on, off)
    await vi.waitFor(() => expect(says(again.page)).toBe(true))
  })

  it('is no longer said to wait when it has been published', async () => {
    const { page } = await open(on, off)
    await vi.waitFor(() => expect(says(page)).toBe(true))
    await click(page.find((element) => element.textContent === admin.site.publish))
    await vi.waitFor(() => expect(says(page)).toBe(false))
  })

  it('says nothing when it is on there', async () => {
    const { page } = await open(on, on)
    await new Promise((done) => setTimeout(done, 20))
    expect(says(page)).toBe(false)
  })
})

describe('the cards in admin', () => {
  it('all start folded, so that the whole page fits in one view', async () => {
    const { card } = await open({ texts: {} })
    const titles = [
      theme.title, figure.title, lists.lines, situation.title, groups.hero, groups.about, lists.timeline, lists.offline, groups.contact,
      sections.title, admin.site.featuresTitle, admin.site.versions,
    ]
    expect(titles.filter((title) => card(title).isOpen())).toEqual([])
  })

  it('say what is chosen, also before it is saved', async () => {
    const { card } = await open({ texts: {}, theme: { mode: 'FIXED', name: 'lucia' } })
    const colours = card(theme.title)
    expect(colours.summary()).toBe('Lucia, fast tema')
    await write(colours.field(1), 'summer')
    expect(colours.summary()).toBe('Sommar, fast tema')
  })

  it('cannot be reached with the keyboard while they are folded', async () => {
    const hero = (await open({ texts: {} })).card(groups.hero)
    expect(hero.isInert()).toBe(true)
    await hero.toggle()
    expect(hero.isInert()).toBe(false)
    await hero.toggle()
    expect(hero.isInert()).toBe(true)
  })

  it('unfold and fold with the title', async () => {
    const hero = (await open({ texts: {} })).card(groups.hero)
    await hero.toggle()
    expect(hero.isOpen()).toBe(true)
    await hero.toggle()
    expect(hero.isOpen()).toBe(false)
  })

  it('keep what is written when they are folded, and say that it is not saved', async () => {
    const { card, save } = await open({ texts: {} })
    const hero = card(groups.hero)
    expect(hero.status()).toBe('')
    expect(save().hasAttribute('disabled')).toBe(true)
    await hero.toggle()
    await write(hero.field(), 'Ny etikett')
    await hero.toggle()
    expect(hero.status()).toContain(fold.changed)
    expect(card(groups.about).status()).toBe('')
    expect(save().hasAttribute('disabled')).toBe(false)
    await hero.toggle()
    expect(hero.field()).toMatchObject({ value: 'Ny etikett' })
  })

  it('say when the English text is missing while they are folded', async () => {
    const lines = (await open({ texts: {}, lists: { lines: [{ sv: 'Hej', en: '' }] } })).card(lists.lines)
    expect(lines.status()).toBe(fold.gaps_one.replace('{{count}}', '1'))
    await lines.toggle()
    expect(lines.status()).toBe('')
  })

  it('unfold when a field in them stops the form from being saved', async () => {
    const { card } = await open({ texts: {}, situation: { type: 'CUSTOM', until: null, then: null, custom: { sv: 'x', en: 'x' } } })
    const own = card(situation.title)
    expect(own.isOpen()).toBe(false)
    await send('invalid', own.field(2))
    expect(own.isOpen()).toBe(true)
  })

  it('show what the server did not accept, on the card with the field', async () => {
    const { page, card } = await open({ texts: {} })
    const hero = card(groups.hero)
    await hero.toggle()
    await write(hero.field(), 'Ny etikett')
    await hero.toggle()
    const problem = { detail: 'Nope', field: 'texts.hero.selfHosted.sv' }
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(JSON.stringify(problem), { status: 400 })))
    await send('submit', page.find((element) => element.tagName === 'FORM'))
    await vi.waitFor(() => expect(hero.status()).toContain(fold.error.replace('{{message}}', 'Nope')))
    expect(card(groups.about).status()).toBe('')
    expect(dom.location.assign).not.toHaveBeenCalled()
  })
})

describe('the bar with the buttons', () => {
  const has = (page: FakeElement, text: string) => page.all().some((element) => element.tagName === 'BUTTON' && element.textContent === text)

  it('only offers to save and publish while there is something to save or publish', async () => {
    const { page } = await open({ texts: {} })
    expect(has(page, admin.site.save)).toBe(true)
    await click(page.find((element) => element.textContent === admin.site.publish))
    await vi.waitFor(() => expect(has(page, admin.site.publish)).toBe(false))
    expect(has(page, admin.site.save)).toBe(false)
    expect(has(page, admin.site.discard)).toBe(false)
    expect(has(page, admin.site.previewButton)).toBe(true)
  })
})
