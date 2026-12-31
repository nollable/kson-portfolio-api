import type { TFunction } from 'i18next'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import type { SiteSettings } from '../../../api/types'
import sv from '../../../i18n/locales/sv.json'
import type { Card, SiteForm } from './siteForm'

const now = Date.parse('2026-12-26T10:00:00Z')
let summarize: (card: Card, change: (form: SiteForm) => void) => string
let summary: (card: Card, settings?: Partial<SiteSettings>, language?: 'sv' | 'en') => string

beforeAll(async () => {
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  const i18n = (await import('../../../i18n')).default
  await import('../../../i18n/admin')
  const { toForm } = await import('./siteForm')
  const { cardSummary } = await import('./siteSummary')
  const inLanguage = (card: Card, form: SiteForm, language: 'sv' | 'en') => cardSummary(card, form, {
    t: i18n.getFixedT(language, 'admin'), site: i18n.getFixedT(language) as TFunction, language, now, outfit: { head: 'santa', body: 'christmas-sweater' },
  })
  summary = (card, settings = {}, language = 'sv') => inLanguage(card, toForm({ texts: {}, ...settings }), language)
  summarize = (card, change) => {
    const form = toForm({ texts: {} })
    change(form)
    return inLanguage(card, form, 'sv')
  }
})

describe('what is chosen in a card', () => {
  it('says the theme and why it is that one', () => {
    expect(summary('theme')).toBe('Jul, efter datum')
    expect(summary('theme', { theme: { mode: 'FIXED', name: 'summer' } }, 'en')).toBe('Summer, fixed theme')
    expect(summary('theme', { theme: { mode: 'NEUTRAL', name: null } })).toBe('Neutralt')
  })

  it('says what the figure wears from the top, and if the weather is on', () => {
    expect(summary('figure')).toBe('Tomteluva, Jultröja · vädret på')
    expect(summary('figure', { weather: { enabled: false } })).toContain('vädret av')
  })

  it('says the situation, and what comes after the end date', () => {
    expect(summary('situation')).toBe('Öppen för jobb')
    expect(summary('situation', { situation: { type: 'INTERNSHIP', until: '2027-03-05', then: 'EMPLOYED', custom: null } }))
      .toBe('På LIA till och med 5 mars, sedan Jobbar')
    expect(summary('situation', { situation: { type: 'CUSTOM', until: null, then: null, custom: { sv: 'Bygger', en: '' } } }, 'en')).toBe('Bygger')
  })

  it('says how long the lists are', () => {
    expect(summary('lines', { lists: { lines: [{ sv: 'Hej', en: '' }] } })).toBe('1 replik')
    expect(summary('lines', { lists: { lines: [] } })).toBe('Ingen pratbubbla')
    expect(summary('offline', { lists: { offline: [{ sv: 'Bygger', en: '' }, { sv: 'Spelar', en: '' }] } })).toBe('2 punkter · Bygger, Spelar')
    expect(summary('offline', { lists: { offline: [] } })).toBe('Tom')
  })

  it('says which sections are hidden and how many features are off', () => {
    expect(summary('sections', { sections: [{ id: 'om', visible: true }, { id: 'karta', visible: false }] }))
      .toBe('Om mig, Överst på sidan, Projekt, Homelab · Dolt: Kartan')
    expect(summary('features')).toBe('Allt är på')
    expect(summary('features', { features: { game: false } })).toMatch(/^\d+ av \d+ är på$/)
  })

  it('says which garage it is, and what the room looks like', () => {
    expect(summary('room')).toBe('Klassiska garaget')
    expect(summary('room', { garage: { view: 'ROOM', style: 'NEON', decor: false, items: { sofa: false } } }))
      .toBe('Rummet snett uppifrån · Neon · pyntet av · prylar: 9 av 10 är på')
  })

  it('shows the text itself for the texts', () => {
    expect(summary('hero', { texts: { 'hero.title': { sv: 'Hej', en: 'Hi' } } }, 'en')).toBe('Hi')
  })

  it('says that the garage counts the motorcycles until it has a heading of its own', () => {
    expect(summary('garage')).toMatch(/^Räknar hojarna själv · /)
    expect(summary('garage', { texts: { 'mc.garage.ownHeading': { sv: 'Mitt garage', en: '' } } })).toMatch(/^Mitt garage · /)
  })

  it('shows the standard text when the field is emptied, as the page does', () => {
    const text = summarize('about', (form) => { form.texts['about.heading'] = { sv: ' ', en: 'Something else' } })
    expect(text).toBe(sv.about.heading)
  })
})
