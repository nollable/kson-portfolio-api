import { describe, expect, it } from 'vitest'
import type { SiteSettings } from '../../../api/types'
import { otherChanges, swedishDay } from './otherChanges'

const TODAY = '2026-01-01'
const published: SiteSettings = { texts: {}, theme: { mode: 'AUTO', name: null }, sections: [{ id: 'om', visible: true }, { id: 'hero', visible: true }] }
const changes = (draft: Partial<SiteSettings>, base = published) => otherChanges({ ...base, ...draft }, base, TODAY)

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

  it('leaves out a text that visitors do not get because its section is hidden', () => {
    const hidden: SiteSettings = { ...published, sections: [{ id: 'om', visible: false }] }
    expect(otherChanges({ ...hidden, texts: { 'about.p1': { sv: 'Gömd', en: '' } } }, hidden, TODAY)).toEqual([])
  })

  it('compares the situation as it applies today', () => {
    const draft: SiteSettings = { ...published, situation: { type: 'JOB_SEEKING', until: '2025-12-31', then: 'CUSTOM', custom: null } }
    const now: SiteSettings = { ...published, situation: { type: 'CUSTOM', until: null, then: null, custom: null } }
    expect(otherChanges(draft, now, TODAY)).toEqual([])
  })
})

it('reads the day in Swedish time', () => {
  expect(swedishDay(new Date('2025-12-31T23:30:00Z'))).toBe('2026-01-01')
})
