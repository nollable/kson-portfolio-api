import { describe, expect, it } from 'vitest'
import type { SiteDraft, SiteSettings, Situation } from '../../../api/types'
import { STANDARD_LISTS } from '../../../site/lists'
import { moveItem } from '../projectOrder'
import {
  afterChange, CARDS, cardGaps, cardOf, changedCards, countGaps, emptyText, isDirty, isStandardList, listGap, newRow, ownGap, textGap, toForm, toSettings,
  type SiteForm,
} from './siteForm'
import { standardText } from './siteTexts'

const saved: SiteSettings = { texts: {} }
const form = toForm(saved)
const title = standardText('hero.title')
const withTitle = (sv: string, en: string) => ({ ...form, texts: { ...form.texts, 'hero.title': { sv, en } } })

describe('texts', () => {
  it('shows the standard texts, which are neither a change nor saved', () => {
    expect(form.texts['hero.title']).toEqual(title)
    expect(isDirty(saved, form)).toBe(false)
    expect(toSettings(saved, form)).toMatchObject({ texts: {}, lists: { timeline: null, offline: null, lines: null } })
  })

  it('removes the change when the field is reset', () => {
    const changed = toSettings(saved, withTitle('Ny', 'New'))
    expect(changed.texts).toEqual({ 'hero.title': { sv: 'Ny', en: 'New' } })
    expect(toSettings(changed, withTitle(title.sv, title.en)).texts).toEqual({})
  })

  it('keeps the settings that are not in the form', () => {
    const other = { ...saved, weather: { enabled: false } }
    expect(toSettings(other, toForm(other))).toHaveProperty('weather', other.weather)
  })
})

describe('missing English', () => {
  it('is when only the Swedish text is changed', () => {
    expect(textGap('hero.title', { sv: 'Ny', en: title.en })).toBe('englishUnchanged')
    expect(textGap('hero.title', { sv: 'Ny', en: '' })).toBe('englishUnchanged')
    expect(textGap('hero.title', { sv: 'Ny', en: 'New' })).toBeNull()
    expect(textGap('hero.title', title)).toBeNull()
    expect(ownGap({ sv: 'Ny', en: ' ' })).toBe('englishMissing')
    expect(ownGap(emptyText())).toBeNull()
  })

  it('is when the Swedish text of a standard item is changed', () => {
    const { offline } = STANDARD_LISTS
    const changed = { sv: 'Ny', en: offline[0].en }
    expect(listGap(changed, offline)).toBe('englishUnchanged')
    expect(listGap(offline[0], offline)).toBeNull()
    expect(listGap({ sv: 'Ny', en: 'New' }, offline)).toBeNull()
    expect(listGap({ sv: 'Ny', en: '' }, offline)).toBe('englishMissing')
    const [first, ...rest] = STANDARD_LISTS.timeline
    const timeline = [{ ...first, title: { ...first.title, sv: 'Ny' } }, ...rest].map(newRow)
    expect(countGaps({ ...form, timeline, offline: [newRow(changed)] })).toBe(2)
  })

  it('is counted over the whole form', () => {
    expect(countGaps(form)).toBe(0)
    expect(countGaps({ ...withTitle('Ny', title.en), lines: [newRow({ sv: 'Hej', en: '' })] })).toBe(2)
  })
})

describe('lists', () => {
  it('can be added to, removed from and reordered', () => {
    const { offline } = STANDARD_LISTS
    const changed = { ...form, offline: moveItem([...form.offline.slice(1), newRow({ sv: ' Fiske ', en: '' })], 4, 0) }
    expect(toSettings(saved, changed).lists?.offline).toEqual([{ sv: 'Fiske', en: '' }, ...offline.slice(1)])
    expect(isStandardList('offline', changed)).toBe(false)
  })

  it('do not save blank rows', () => {
    const changed = { ...form, lines: [...form.lines, newRow(emptyText())] }
    expect(toSettings(saved, changed).lists?.lines).toBeNull()
  })

  it('can be saved empty', () => {
    expect(toSettings(saved, { ...form, lines: [] }).lists?.lines).toEqual([])
  })
})

describe('the situation', () => {
  it('has nothing after it without an end date', () => {
    const situation = { type: 'EMPLOYED', until: null, then: 'VACATION', custom: emptyText() } as const
    expect(toSettings(saved, { ...form, situation }).situation).toEqual({ type: 'EMPLOYED', until: null, then: null, custom: null })
  })
})

describe('the custom situation', () => {
  const custom = { sv: 'Pluggar', en: 'Studying' }
  const save = (situation: Situation) => toSettings(saved, { ...form, situation }).situation?.custom

  it('is saved only while it is chosen', () => {
    expect(save({ type: 'CUSTOM', until: null, then: null, custom })).toEqual(custom)
    expect(save({ type: 'EMPLOYED', until: '2026-07-31', then: 'CUSTOM', custom })).toEqual(custom)
    expect(save({ type: 'EMPLOYED', until: null, then: null, custom })).toBeNull()
    expect(save({ type: 'EMPLOYED', until: '2026-07-31', then: 'VACATION', custom })).toBeNull()
  })
})

describe('the theme', () => {
  it('follows the date until another one is saved', () => {
    expect(form.theme).toEqual({ mode: 'AUTO', name: null })
    const theme = { mode: 'FIXED', name: 'lucia' } as const
    const changed = toSettings(saved, { ...form, theme })
    expect(changed.theme).toEqual(theme)
    expect(toForm(changed).theme).toEqual(theme)
  })
})

describe('the garage', () => {
  it('is saved when something in it is changed', () => {
    const garage = { ...form.garage, style: 'NEON' as const, items: { ...form.garage.items, sofa: false } }
    const changed = toSettings(saved, { ...form, garage })
    expect(changed.garage).toEqual(garage)
    expect(toForm(changed).garage).toEqual(garage)
  })

  it('is left alone when it is not, even when something else is', () => {
    expect(toSettings(saved, { ...form, weather: false }).garage).toBeUndefined()
    const garage = { view: 'ROOM' } as const
    const before: SiteSettings = { ...saved, garage }
    expect(toSettings(before, { ...toForm(before), weather: false }).garage).toEqual(garage)
  })
})

describe('the sections', () => {
  it('are saved in their order, with what is hidden', () => {
    const sections = moveItem(form.sections, 4, 0).map((section) => ({ ...section, visible: section.id !== 'karta' }))
    const changed = toSettings(saved, { ...form, sections })
    expect(changed.sections?.map(({ id }) => id)).toEqual(['om', 'hero', 'karta', 'projekt', 'homelab'])
    expect(changed.sections?.filter(({ visible }) => !visible)).toEqual([{ id: 'karta', visible: false }])
    expect(isDirty(saved, { ...form, sections })).toBe(true)
    expect(isDirty(changed, toForm(changed))).toBe(false)
  })
})

describe('after a change', () => {
  const draft = (settings: SiteSettings, version: number): SiteDraft => ({ settings, hasDraft: true, version, updatedAt: null })
  const before = { draft: draft(saved, 1), form: 3 }

  it.each(['saved', 'publishedNow'] as const)('%s keeps the form, so that what is typed meanwhile stays', (done) => {
    expect(afterChange(before, draft(saved, 2), done)).toEqual({ draft: draft(saved, 2), form: 3 })
  })

  it.each(['discarded', 'restored'] as const)('%s gives a new form', (done) => {
    expect(afterChange(before, draft(saved, 2), done).form).toBe(4)
  })

  it('what is typed while saving is an unsaved change', () => {
    const sent = toSettings(saved, withTitle('Först', 'First'))
    expect(isDirty(sent, withTitle('Först', 'First'))).toBe(false)
    expect(isDirty(sent, withTitle('Först och sedan', 'First'))).toBe(true)
  })
})

describe('the cards', () => {
  const change: Record<(typeof CARDS)[number], Partial<SiteForm>> = {
    situation: { situation: { type: 'EMPLOYED', until: null, then: null, custom: null } },
    theme: { theme: { mode: 'FIXED', name: 'lucia' } },
    figure: { clothes: { ...form.clothes, head: 'cap' } },
    sections: { sections: moveItem(form.sections, 0, 1) },
    hero: withTitle('Ny', 'New'),
    about: { texts: { ...form.texts, 'about.p1': { sv: 'Ny', en: 'New' } } },
    timeline: { timeline: [] },
    offline: { offline: [] },
    lines: { lines: [] },
    contact: { texts: { ...form.texts, 'contact.name': { sv: 'Ny', en: 'New' } } },
    room: { garage: { ...form.garage, view: 'ROOM' } },
    garage: { texts: { ...form.texts, 'mc.garage.lead': { sv: 'Ny', en: 'New' } } },
    bike: { texts: { ...form.texts, 'mc.bike.log.title': { sv: 'Ny', en: 'New' } } },
    features: { features: { ...form.features, game: false } },
  }

  it.each(CARDS)('%s is the only one changed when something in it is', (card) => {
    expect(changedCards(saved, { ...form, ...change[card] })).toEqual([card])
  })

  it('the figure is changed when the weather is turned off', () => {
    expect(changedCards(saved, { ...form, weather: false })).toEqual(['figure'])
  })

  it('the movements of the figure are kept when the clothes change', () => {
    const before: SiteSettings = { ...saved, figure: { head: 'cap', idle: 'breathe', click: 'spin' } }
    const opened = toForm(before)
    const settings = toSettings(before, { ...opened, clothes: { ...opened.clothes, head: 'santa' } })
    expect(settings.figure).toMatchObject({ head: 'santa', idle: 'breathe', click: 'spin' })
  })

  it('the figure is changed when a movement is', () => {
    expect(form.moves).toEqual({ idle: 'bob', click: 'pop' })
    const moved: SiteForm = { ...form, moves: { idle: 'nod', click: 'jump' } }
    expect(changedCards(saved, moved)).toEqual(['figure'])
    expect(toForm(toSettings(saved, moved)).moves).toEqual(moved.moves)
  })

  it('are all unchanged when the form is', () => {
    expect(changedCards(saved, form)).toEqual([])
  })

  it('count the line of a situation only when it is chosen', () => {
    const texts = { ...form.texts, 'situation.EMPLOYED.line': { ...form.texts['situation.EMPLOYED.line'], sv: 'Ny' } }
    expect(cardGaps('situation', { ...form, texts })).toBe(0)
    expect(cardGaps('situation', { ...form, ...change.situation, texts })).toBe(1)
  })

  it.each([
    ['texts.hero.title.sv', 'hero'], ['texts.situation.EMPLOYED.line.sv', 'situation'], ['situation.custom', 'situation'],
    ['lists.lines[2].en', 'lines'], ['lists.timeline', 'timeline'], ['theme.name', 'theme'], ['sections[1].id', 'sections'], ['figure.head', 'figure'], ['weather.enabled', 'figure'], ['features.nope', 'features'],
    ['garage.view', 'room'], ['garage.items.sofa', 'room'], ['texts.mc.garage.free.name.sv', 'garage'], ['texts.mc.bike.back.en', 'bike'],
    ['comment', undefined], [null, undefined],
  ])('%s is in %s', (field, card) => {
    expect(cardOf(field)).toBe(card)
  })
})
