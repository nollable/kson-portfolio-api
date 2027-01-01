import { describe, expect, it } from 'vitest'
import type { SiteSettings } from '../../../api/types'
import { otherChanges, swedishDay } from './otherChanges'

const TODAY = '2026-01-01'
const published: SiteSettings = { texts: {}, theme: { mode: 'AUTO', name: null }, sections: [{ id: 'om', visible: true }, { id: 'hero', visible: true }] }
const changes = (draft: Partial<SiteSettings>, base = published) => otherChanges({ ...base, ...draft }, null, base, TODAY).parts

describe('otherChanges', () => {
  it('ignores the look of the homelab', () => {
    expect(changes({ homelab: { view: 'RACK' } })).toEqual([])
  })

  it('names the parts that differ', () => {
    expect(changes({ theme: { mode: 'FIXED', name: 'NEWYEAR' }, texts: { 'about.p1': { sv: 'Ny', en: 'New' } } })).toEqual(['texts', 'theme'])
  })

  it('does not care about the order of keys, or empty against missing', () => {
    expect(changes({ lists: { lines: null }, texts: {} })).toEqual([])
  })

  it('says that hidden parts cannot be compared when only the public answer is known', () => {
    const hidden: SiteSettings = { ...published, sections: [{ id: 'om', visible: false }] }
    const draft: SiteSettings = { ...hidden, texts: { 'about.p1': { sv: 'Gömd', en: '' } } }
    expect(otherChanges(draft, null, hidden, TODAY)).toEqual({ parts: [], hidden: true })
  })

  it('names a changed text in a hidden section when all that is published is known', () => {
    const full: SiteSettings = { ...published, sections: [{ id: 'om', visible: false }] }
    const draft: SiteSettings = { ...full, texts: { 'about.p1': { sv: 'Gömd', en: '' } } }
    expect(otherChanges(draft, full, full, TODAY)).toEqual({ parts: ['texts'], hidden: false })
  })

  it('compares the situation as it applies today', () => {
    const draft: SiteSettings = { ...published, situation: { type: 'JOB_SEEKING', until: '2025-12-31', then: 'CUSTOM', custom: null } }
    const now: SiteSettings = { ...published, situation: { type: 'CUSTOM', until: null, then: null, custom: null } }
    expect(otherChanges(draft, null, now, TODAY).parts).toEqual([])
  })
})

it('reads the day in Swedish time', () => {
  expect(swedishDay(new Date('2025-12-31T23:30:00Z'))).toBe('2026-01-01')
})
