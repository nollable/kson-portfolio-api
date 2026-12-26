import { describe, expect, it } from 'vitest'
import type { SiteSettings } from '../../../api/types'
import { shownText, standardText, withText } from './siteTexts'

const KEY = 'hero.title'
const standard = standardText(KEY)
const untouched: SiteSettings = { texts: {} }

describe('siteTexts', () => {
  it('shows the standard text when nothing is changed', () => {
    expect(standard.sv).not.toBe('')
    expect(shownText(untouched, KEY)).toEqual(standard)
  })

  it('shows the standard text only in the language that is not changed', () => {
    expect(shownText({ texts: { [KEY]: { sv: 'Ny', en: '' } } }, KEY)).toEqual({ sv: 'Ny', en: standard.en })
  })

  it('saves only the language that differs from the standard text', () => {
    expect(withText(untouched, KEY, { sv: ' Ny ', en: standard.en }).texts).toEqual({ [KEY]: { sv: 'Ny', en: '' } })
  })

  it('removes the change when the fields are emptied', () => {
    const changed: SiteSettings = { texts: { [KEY]: { sv: 'Ny', en: 'New' }, 'hero.lead': { sv: 'Kvar', en: '' } } }
    expect(withText(changed, KEY, { sv: '', en: standard.en }).texts).toEqual({ 'hero.lead': { sv: 'Kvar', en: '' } })
  })

  it('keeps the settings it does not know about', () => {
    const settings = { ...untouched, sections: [{ id: 'om' as const, visible: false }] }
    expect(withText(settings, KEY, { sv: 'Ny', en: '' })).toHaveProperty('sections', settings.sections)
  })
})
