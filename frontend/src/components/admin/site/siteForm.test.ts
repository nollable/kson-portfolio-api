import { describe, expect, it } from 'vitest'
import type { SiteDraft, SiteSettings } from '../../../api/types'
import { STANDARD_LISTS } from '../../../site/lists'
import { moveItem } from '../projectOrder'
import { afterChange, countGaps, emptyText, isDirty, isStandardList, newRow, ownGap, textGap, toForm, toSettings } from './siteForm'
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
    const other = { ...saved, sections: [{ id: 'om', visible: false }] }
    expect(toSettings(other, toForm(other))).toHaveProperty('sections', other.sections)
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
