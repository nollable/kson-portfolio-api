import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteSettings, Situation } from '../api/types'
import { TEXT_GROUPS } from '../components/admin/site/siteForm'
import sv from '../i18n/locales/sv.json'
import { currentSituation, dayInSweden } from './situation'

type Language = 'sv' | 'en'

/** Startsidan som HTML med de här inställningarna. */
async function page(settings: Partial<SiteSettings>, language: Language = 'sv'): Promise<string> {
  const { applySite } = await import('./site')
  applySite({ texts: {}, ...settings })
  await (await import('../i18n')).default.changeLanguage(language)
  const HomePage = (await import('../pages/HomePage')).default
  const client = new QueryClient()
  client.setQueryData(['cv'], [])
  return renderToStaticMarkup(
    <QueryClientProvider client={client}><MemoryRouter><HomePage /></MemoryRouter></QueryClientProvider>,
  )
}

const situation = (change: Partial<Situation>): Situation => ({ type: 'JOB_SEEKING', until: null, then: null, custom: null, ...change })
const at = (iso: string) => new Date(iso).getTime()
const blinking = (html: string) => /<li class="is-now">.*?<\/li>/.exec(html)?.[0]

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
  vi.setSystemTime('2026-01-01T10:00:00Z')
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, matchMedia: () => ({ matches: false }) })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('texts', () => {
  // Syns först efter ett klick eller när CV:t är uppladdat.
  const HIDDEN = ['contact.cv', 'contact.cvSv', 'contact.cvEn', 'contact.copied']
  const visible = [...TEXT_GROUPS.hero, ...TEXT_GROUPS.about, ...TEXT_GROUPS.contact, 'situation.JOB_SEEKING.line']
    .filter((key) => !HIDDEN.includes(key))

  it.each(['sv', 'en'] as const)('every one can be changed (%s)', async (language) => {
    const mark = (key: string, lng: Language) => `[${lng} ${key}]`
    const html = await page({ texts: Object.fromEntries(visible.map((key) => [key, { sv: mark(key, 'sv'), en: mark(key, 'en') }])) }, language)
    for (const key of visible) expect(html).toContain(mark(key, language))
  })

  it('shows HTML as text', async () => {
    const evil = '<script>alert(1)</script><b>fet</b>'
    const text = { sv: evil, en: evil }
    const html = await page({
      texts: Object.fromEntries(visible.map((key) => [key, text])),
      lists: { timeline: [{ when: text, title: text, text }], offline: [text], lines: [text] },
      situation: situation({ type: 'CUSTOM', custom: text }),
    })
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<b>')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;&lt;b&gt;fet&lt;/b&gt;')
  })

  it('shows i18next syntax as it was written', async () => {
    const written = '$t(hero.github) och {{namn}}'
    expect(await page({ texts: { 'hero.lead': { sv: written, en: '' } } })).toContain(`<p class="lead">${written}</p>`)
  })
})

describe('lists', () => {
  it('shows the standard lists when nothing is changed, and the last item in the timeline blinks', async () => {
    const html = await page({})
    for (const text of Object.values(sv.about.offline)) expect(html).toContain(text)
    expect(html.match(/is-now/g)).toHaveLength(1)
    expect(blinking(html)).toContain(sv.about.timeline.now.title)
  })

  it('shows the items in the saved order and moves the blinking to the last one', async () => {
    const item = (title: string) => ({ when: { sv: '', en: '' }, title: { sv: title, en: '' }, text: { sv: '', en: '' } })
    const html = await page({ lists: { timeline: [item('Tvåan'), item('Ettan')], offline: [{ sv: 'Fiske', en: 'Fishing' }] } })
    expect(html.indexOf('Tvåan')).toBeLessThan(html.indexOf('Ettan'))
    expect(blinking(html)).toContain('Ettan')
    expect(html).toContain('Fiske')
    expect(html).not.toContain(sv.about.offline.gym)
  })

  it('shows the Swedish text when the English one is missing', async () => {
    expect(await page({ lists: { offline: [{ sv: 'Fiske', en: '' }] } }, 'en')).toContain('Fiske')
  })

  it('leaves out an empty list', async () => {
    const html = await page({ lists: { timeline: [], offline: [], lines: [] } })
    for (const mark of ['class="timeline"', 'class="offline"', 'contact-bubble']) expect(html).not.toContain(mark)
  })
})

describe('the situation', () => {
  it.each([
    ['JOB_SEEKING', 'Öppen för jobb', 'Open to work'],
    ['INTERNSHIP', 'På LIA', 'On internship'],
    ['EMPLOYED', 'Jobbar', 'Employed'],
    ['VACATION', 'Semester', 'On vacation'],
    ['CUSTOM', 'Pluggar', 'Studying'],
  ] as const)('%s changes the label, the status and the line under the name', async (type, swedish, english) => {
    for (const [language, label] of [['sv', swedish], ['en', english]] as const) {
      const html = await page({ situation: situation({ type, custom: { sv: 'Pluggar', en: 'Studying' } }) }, language)
      expect(html).toContain(`<span class="pill accent">● ${label}</span>`)
      expect(html).toContain(`<span class="contact-status"><i aria-hidden="true"></i> ${label}</span>`)
      const { default: i18n } = await import('../i18n')
      const line = type === 'CUSTOM' ? label : i18n.t(`situation.${type}.line`)
      expect(html).toContain(`<p class="muted">${i18n.t('contact.intro')} ${line}</p>`)
    }
  })

  const vacation = situation({ type: 'VACATION', until: '2026-07-31', then: 'EMPLOYED' })

  it('applies the whole last day and changes at midnight in Sweden', () => {
    // Sommartid: midnatt i Sverige är 22:00 UTC.
    expect(currentSituation(vacation, at('2026-07-31T21:59:59Z'))).toBe('VACATION')
    expect(currentSituation(vacation, at('2026-07-31T22:00:00Z'))).toBe('EMPLOYED')
  })

  it('changes at midnight in Sweden in the winter too', () => {
    const winter = { ...vacation, until: '2026-12-31' }
    expect(currentSituation(winter, at('2026-12-31T22:59:59Z'))).toBe('VACATION')
    expect(currentSituation(winter, at('2026-12-31T23:00:00Z'))).toBe('EMPLOYED')
  })

  it('writes the day as in the settings', () => {
    expect(dayInSweden(at('2026-01-01T10:00:00Z'))).toBe('2026-01-01')
  })

  it('never ends without an end date', () => {
    expect(currentSituation(situation({ type: 'EMPLOYED', then: 'VACATION' }), at('2099-01-01T10:00:00Z'))).toBe('EMPLOYED')
  })

  it('changes on the page the day after', async () => {
    vi.setSystemTime('2026-07-31T12:00:00Z')
    expect(await page({ situation: vacation })).toContain('● Semester')
    vi.setSystemTime('2026-08-01T12:00:00Z')
    expect(await page({ situation: vacation })).toContain('● Jobbar')
  })
})

describe('the preview bar', () => {
  it.each([[true, sv.preview.text], [false, sv.preview.noDraft]])('hasDraft %s: says what is shown', async (hasDraft, text) => {
    vi.stubGlobal('fetch', () => Promise.resolve(new Response(JSON.stringify({ settings: { texts: {} }, hasDraft, version: 1, updatedAt: null }))))
    const { loadSite, isPreview } = await import('./site')
    await loadSite({ pathname: '/', search: '?preview=1' })
    const PreviewBar = (await import('../components/layout/PreviewBar')).default
    expect(renderToStaticMarkup(<MemoryRouter><PreviewBar /></MemoryRouter>)).toContain(text)
    expect(isPreview()).toBe(true)
  })
})
