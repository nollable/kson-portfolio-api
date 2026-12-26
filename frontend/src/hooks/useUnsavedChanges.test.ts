import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addUnsavedChanges, forgetUnsavedChanges, isChanged, leavesTab, losesChanges, openMailWithoutAsking } from './useUnsavedChanges'

// i18n sätter språket på sidan när den laddas.
vi.hoisted(() => vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }))

const place = (pathname: string, search = '') => ({ pathname, search })
const letters = place('/admin/jobs', '?tab=letters')

let page: EventTarget

/** Om webbläsaren frågar när fliken stängs. */
const asksOnClose = () => !page.dispatchEvent(new Event('beforeunload', { cancelable: true }))

beforeEach(() => {
  page = new EventTarget()
  vi.stubGlobal('window', page)
})

afterEach(() => {
  forgetUnsavedChanges()
  vi.unstubAllGlobals()
})

describe('leaving', () => {
  it('asks nothing when nothing is changed', () => {
    expect(losesChanges(place('/admin/site'), place('/'))).toBe(false)
    expect(asksOnClose()).toBe(false)
  })

  it('asks when a form is changed, until it is saved', () => {
    const saved = addUnsavedChanges()
    expect(losesChanges(place('/admin/site'), place('/'))).toBe(true)
    expect(asksOnClose()).toBe(true)
    saved()
    expect(losesChanges(place('/admin/site'), place('/'))).toBe(false)
    expect(asksOnClose()).toBe(false)
  })

  it('still asks when one of two changed forms is saved', () => {
    const saved = addUnsavedChanges()
    addUnsavedChanges()
    saved()
    expect(losesChanges(place('/admin/jobs/1'), place('/'))).toBe(true)
    expect(asksOnClose()).toBe(true)
  })

  it('does not ask about links and filters that keep the form on the page', () => {
    addUnsavedChanges()
    expect(losesChanges(place('/'), place('/'))).toBe(false)
    expect(losesChanges(place('/admin/jobs'), place('/admin/jobs', '?tab=board'))).toBe(false)
  })

  it('asks when the tab with the form is left', () => {
    addUnsavedChanges(leavesTab)
    expect(losesChanges(letters, letters)).toBe(false)
    expect(losesChanges(letters, place('/admin/jobs'))).toBe(true)
    expect(losesChanges(letters, place('/admin'))).toBe(true)
  })

  it('does not ask when a mail link is opened, but does again afterwards', () => {
    vi.useFakeTimers()
    addUnsavedChanges()
    openMailWithoutAsking()
    expect(asksOnClose()).toBe(false)
    vi.runAllTimers()
    expect(asksOnClose()).toBe(true)
    vi.useRealTimers()
  })

  it('asks nothing after the code has saved and changes page itself', () => {
    addUnsavedChanges()
    forgetUnsavedChanges()
    expect(losesChanges(place('/admin/projects/new'), place('/admin/projects'))).toBe(false)
    expect(asksOnClose()).toBe(false)
  })
})

describe('isChanged', () => {
  it('compares the fields, and an emptied field is the same as one never filled in', () => {
    expect(isChanged({ role: null, tags: ['a'] }, { role: null, tags: ['a'] })).toBe(false)
    expect(isChanged<{ role: string | null }>({ role: null }, { role: '' })).toBe(false)
    expect(isChanged<{ role: string | null }>({ role: null }, { role: 'x' })).toBe(true)
  })
})
