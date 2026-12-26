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
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('[]')))
})

afterEach(async () => {
  await unmount()
  vi.unstubAllGlobals()
})

/** Adminsidan med de här inställningarna i utkastet. */
async function open(settings: SiteSettings) {
  const { MemoryRouter } = await import('react-router')
  const AdminSitePage = (await import('../../../pages/AdminSitePage')).default
  const client = new QueryClient()
  const loaded: LoadedDraft = { draft: { settings, hasDraft: true, version: 1, updatedAt: null }, form: 0 }
  client.setQueryData(['admin-site'], loaded)
  const rendered = await render(<QueryClientProvider client={client}><MemoryRouter><AdminSitePage /></MemoryRouter></QueryClientProvider>)
  unmount = rendered.unmount
  const { page } = rendered

  const card = (title: string) => {
    const header = page.find((element) => element.getAttribute('class') === 'site-fold' && element.textContent === title)
    const body = page.find((element) => element.getAttribute('id') === header.getAttribute('aria-controls'))
    return {
      toggle: () => click(header),
      isOpen: () => header.getAttribute('aria-expanded') === 'true' && !body.hasAttribute('hidden'),
      /** Det som läses upp ihop med rubriken. */
      status: () => {
        const id = header.getAttribute('aria-describedby')
        return id === null ? '' : page.find((element) => element.getAttribute('id') === id).textContent
      },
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

const { situation, sections, groups, lists } = admin.site

describe('the cards in admin', () => {
  it('starts with the long ones folded', async () => {
    const { card } = await open({ texts: {} })
    const isOpen = (titles: string[]) => titles.map((title) => card(title).isOpen())
    expect(isOpen([situation.title, sections.title, admin.site.featuresTitle, admin.site.versions])).toEqual([true, true, true, true])
    expect(isOpen([groups.hero, groups.about, groups.contact, lists.timeline, lists.offline, lists.lines])).toEqual(Array(6).fill(false))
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
    await own.toggle()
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
