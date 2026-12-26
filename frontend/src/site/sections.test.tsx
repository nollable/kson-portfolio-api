import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Project, SectionId } from '../api/types'
import sv from '../i18n/locales/sv.json'
import { readSections, SECTIONS } from './sections'

const noop = () => {}

/** Något som bara finns i den sektionen. */
const MARKS: Record<SectionId, string> = {
  hero: 'class="hero"',
  karta: 'id="karta"',
  projekt: 'id="projekt"',
  homelab: 'id="homelab"',
  om: 'id="om"',
}

/** Hela startsidan som HTML, med sektionerna i den här ordningen och de här dolda. */
async function page(order: readonly SectionId[], hidden: SectionId[] = []): Promise<string> {
  const { applySite } = await import('./site')
  applySite({ texts: {}, sections: order.map((id) => ({ id, visible: !hidden.includes(id) })) })
  const Header = (await import('../components/layout/Header')).default
  const Footer = (await import('../components/layout/Footer')).default
  const HomePage = (await import('../pages/HomePage')).default
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><Header onTerminal={noop} /><HomePage /><Footer /></MemoryRouter>
    </QueryClientProvider>,
  )
}

/** Sektionerna i den ordning de kommer i HTML:en. */
const shown = (html: string) =>
  SECTIONS.filter((id) => html.includes(MARKS[id])).sort((a, b) => html.indexOf(MARKS[a]) - html.indexOf(MARKS[b]))

const numbers = (html: string) => [...html.matchAll(/class="eyebrow">(.*?)<\/span>/g)].map((match) => match[1])

const links = (html: string) => [...html.matchAll(/href="\/?#(\w+)"/g)].map((match) => match[1])

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, matchMedia: () => ({ matches: false }) })
})

afterEach(() => {
  vi.doUnmock('../fx/konami')
  vi.doUnmock('../hooks/useHomelab')
  vi.unstubAllGlobals()
})

describe('readSections', () => {
  it('is the standard order when nothing is saved', () => {
    expect(readSections(undefined)).toEqual(SECTIONS.map((id) => ({ id, visible: true })))
  })

  it('puts a section that is not mentioned last', () => {
    expect(readSections([{ id: 'om', visible: false }])).toEqual([
      { id: 'om', visible: false }, ...(['hero', 'karta', 'projekt', 'homelab'] as const).map((id) => ({ id, visible: true })),
    ])
  })
})

describe('the order on the page', () => {
  it('is the same as before when nothing is changed', async () => {
    const html = await page(SECTIONS)
    expect(shown(html)).toEqual(SECTIONS)
    expect(numbers(html)).toEqual(['01 / Projekt', '02 / Homelab', '03 / Om mig'])
    expect(links(html)).toEqual(['projekt', 'homelab', 'om', 'kontakt', 'projekt'])
  })

  it('can be reversed, and the numbers follow', async () => {
    const reversed = SECTIONS.toReversed()
    const html = await page(reversed)
    expect(shown(html)).toEqual(reversed)
    expect(numbers(html)).toEqual(['01 / Om mig', '02 / Homelab', '03 / Projekt'])
  })
})

describe('a hidden section', () => {
  it.each(SECTIONS)('%s is left out, and nothing links to it', async (hidden) => {
    const html = await page(SECTIONS, [hidden])
    expect(shown(html)).toEqual(SECTIONS.filter((id) => id !== hidden))
    expect(links(html)).not.toContain(hidden)
  })

  it('is not counted in the numbers', async () => {
    expect(numbers(await page(SECTIONS, ['projekt']))).toEqual(['01 / Homelab', '02 / Om mig'])
    expect(numbers(await page(SECTIONS, ['homelab']))).toEqual(['01 / Projekt', '02 / Om mig'])
    expect(numbers(await page(SECTIONS, ['hero', 'karta']))).toEqual(['01 / Projekt', '02 / Homelab', '03 / Om mig'])
  })

  it('takes the contact card and its link along when it is Om mig', async () => {
    expect(await page(SECTIONS)).toContain('id="kontakt"')
    const html = await page(SECTIONS, ['om'])
    expect(html).not.toContain('id="kontakt"')
    expect(links(html)).not.toContain('kontakt')
  })

  it('can be every one of them', async () => {
    const html = await page(SECTIONS, [...SECTIONS])
    expect(shown(html)).toEqual([])
    expect(links(html)).toEqual([])
  })

  it('takes the robots along when it is the map, since the arm is drawn there', async () => {
    const useKonami = vi.fn()
    vi.doMock('../fx/konami', async (original) => ({ ...(await original<object>()), useKonami }))
    const html = await page(SECTIONS, ['karta'])
    for (const mark of ['class="kbot"', 'class="konami"']) expect(html).not.toContain(mark)
    expect(useKonami).toHaveBeenCalledWith(expect.any(Function), false)
  })

  it.each([
    [['karta'], true],
    [['homelab'], true],
    [['karta', 'homelab'], false],
  ] as [SectionId[], boolean][])('%j: the machines are fetched: %s', async (hidden, fetched) => {
    const useHomelab = vi.fn(() => ({ data: undefined, isPending: true, error: null }))
    vi.doMock('../hooks/useHomelab', () => ({ useHomelab }))
    await page(SECTIONS, hidden)
    expect(useHomelab).toHaveBeenCalledWith(fetched)
  })
})

describe('the way back from a project', () => {
  const project: Project = {
    slug: 'kson', title: 'kson', summary: '', description: null, techStack: [], repoUrl: null, demoUrl: null,
    status: 'ACTIVE', featured: false, sortOrder: 0, createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-01T10:00:00Z',
    version: 0, imageUrl: null, summaryEn: '', descriptionEn: '',
  }

  it.each([
    [[], '/#projekt', sv.project.all],
    [['projekt'], '/', sv.project.home],
  ] as [SectionId[], string, string][])('with %j hidden goes to %s', async (hidden, href, text) => {
    const { applySite } = await import('./site')
    applySite({ texts: {}, sections: hidden.map((id) => ({ id, visible: false })) })
    const ProjectDetail = (await import('../components/projects/ProjectDetail')).default
    const html = renderToStaticMarkup(<MemoryRouter><ProjectDetail project={project} /></MemoryRouter>)
    expect(html).toContain(`href="${href}"`)
    expect(html).toContain(text)
  })
})
