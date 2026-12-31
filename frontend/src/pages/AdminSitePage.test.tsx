import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SectionSetting, SiteSettings } from '../api/types'
import SectionList from '../components/admin/site/SectionList'
import type { LoadedDraft } from '../components/admin/site/siteForm'
import admin from '../i18n/locales/admin.sv.json'
import { STANDARD_LISTS } from '../site/lists'
import AdminSitePage from './AdminSitePage'

// Testerna har ingen DOM att klicka i. Här samlas fältens props, så att testet kan kryssa i dem själv.
const { inputs } = vi.hoisted(() => {
  // i18n sätter språket på sidan när den laddas.
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  return { inputs: [] as ComponentProps<'input'>[] }
})

vi.mock('react/jsx-dev-runtime', async (original) => {
  const runtime = await original<typeof import('react/jsx-dev-runtime')>()
  const jsxDEV: typeof runtime.jsxDEV = (type, props, ...rest) => {
    if (type === 'input') inputs.push(props as ComponentProps<'input'>)
    return runtime.jsxDEV(type, props, ...rest)
  }
  return { ...runtime, jsxDEV }
})

beforeEach(() => {
  inputs.length = 0
})

/** Adminsidan som HTML, med de här inställningarna i utkastet. */
function pageWith(settings: SiteSettings): string {
  const client = new QueryClient()
  const draft: LoadedDraft = { draft: { settings, hasDraft: true, version: 1, updatedAt: null }, form: 0 }
  client.setQueryData(['admin-site'], draft)
  return renderToStaticMarkup(
    <QueryClientProvider client={client}><MemoryRouter><AdminSitePage /></MemoryRouter></QueryClientProvider>,
  )
}

it('has the cards in three groups, with what belongs to the figure together', () => {
  const { situation, theme, sections, groups, room, lists, figure, featuresTitle, versions, cardGroups } = admin.site
  const headings = [...pageWith({ texts: {} }).matchAll(/<h([23])[^>]*>(?:<button[^>]*>)?([^<]*)</g)].map(([, level, title]) => [level, title])
  expect(headings).toEqual([
    ['2', cardGroups.look], ['3', theme.title], ['3', figure.title], ['3', lists.lines],
    ['2', cardGroups.texts], ['3', situation.title], ['3', groups.hero], ['3', groups.about], ['3', lists.timeline], ['3', lists.offline],
    ['3', groups.contact],
    ['2', cardGroups.mc], ['3', room.title], ['3', groups.garage], ['3', groups.bike],
    ['2', cardGroups.layout], ['3', sections.title], ['3', featuresTitle],
    ['2', versions],
  ])
})

describe('the box "Syns"', () => {
  const sections: SectionSetting[] = [{ id: 'hero', visible: true }, { id: 'projekt', visible: false }]

  /** Kryssar i eller ur rutan för en sektion och ger listan som sparas. */
  function tick(section: string, checked: boolean) {
    const onChange = vi.fn()
    renderToStaticMarkup(<SectionList sections={sections} onChange={onChange} />)
    const box = inputs.find((input) => input['aria-label'] === admin.site.sections.show.replace('{{section}}', section))
    expect(box?.checked).toBe(!checked)
    box?.onChange?.({ target: { checked } } as Parameters<NonNullable<typeof box.onChange>>[0])
    return onChange.mock.calls
  }

  it('hides that section and leaves the others alone', () => {
    expect(tick(admin.site.sections.names.hero, false)).toEqual([[[{ id: 'hero', visible: false }, sections[1]]]])
  })

  it('shows a hidden section again', () => {
    expect(tick(admin.site.sections.names.projekt, true)).toEqual([[[sections[0], { id: 'projekt', visible: true }]]])
  })
})

describe('the warning about the English text', () => {
  /** Listans kort på adminsidan. */
  const card = (name: 'offline' | 'lines', settings: SiteSettings): string =>
    pageWith(settings).split('<section').find((part) => part.includes(`>${admin.site.lists[name]}</button></h3>`)) ?? ''

  it.each(['offline', 'lines'] as const)('is shown under a line in %s where only the Swedish text is changed', (name) => {
    const [first, ...rest] = STANDARD_LISTS[name]
    const html = card(name, { texts: {}, lists: { [name]: [{ ...first, sv: 'Ny' }, ...rest] } })
    expect(html.split(admin.site.englishUnchanged)).toHaveLength(2)
  })

  it.each(['offline', 'lines'] as const)('is shown under a line in %s without an English text', (name) => {
    expect(card(name, { texts: {}, lists: { [name]: [{ sv: 'Ny', en: '' }] } })).toContain(admin.site.englishMissing)
  })

  it.each(['offline', 'lines'] as const)('is not shown in %s when nothing is changed', (name) => {
    const html = card(name, { texts: {} })
    expect(html).toContain(STANDARD_LISTS[name][0].sv)
    expect(html).not.toContain('site-gap')
  })
})
