import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Job, JobFile } from '../../api/jobs'
import admin from '../../i18n/locales/admin.sv.json'
import sv from '../../i18n/locales/sv.json'
import { answerIn, askedIn, click, type FakeElement, installFakeDom, render, send } from '../../test/fakeDom'

let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  vi.stubGlobal('navigator', { userAgent: '' })
})

afterEach(async () => {
  await unmount()
  vi.unstubAllGlobals()
})

async function show(node: ReactNode) {
  const { MemoryRouter } = await import('react-router')
  const AskDialog = (await import('../layout/AskDialog')).default
  const rendered = await render(<QueryClientProvider client={new QueryClient()}><MemoryRouter>{node}<AskDialog /></MemoryRouter></QueryClientProvider>)
  unmount = rendered.unmount
  const { page } = rendered
  return {
    page,
    asked: () => askedIn(page),
    answer: (yes: boolean) => answerIn(page, yes ? sv.common.closeAnyway : sv.common.keepWriting),
    press: (text: string) => click(page.find((element) => element.tagName === 'BUTTON' && element.textContent === text)),
    /** Fältet med den etiketten, så länge formuläret är öppet. */
    field: (label: string) => page.all().find((element) => element.tagName === 'LABEL' && element.childNodes[0]?.textContent === label)
      ?.find((element) => element.tagName === 'INPUT') as (FakeElement & { value: string }) | undefined,
  }
}

async function write(field: FakeElement | undefined, value: string) {
  Object.assign(field!, { value })
  await send('input', field!)
}

const QUESTION = sv.common.unsavedClose
const { jobs, common } = admin

describe('"Ny ansökan"', () => {
  const company = jobs.field.company

  async function open() {
    vi.stubGlobal('fetch', async (_: string, init?: RequestInit) =>
      Response.json(init?.method === 'POST' ? { job: { id: 1, company: 'Acme' }, events: [], interviews: [] } : []))
    const AdminJobsPage = (await import('../../pages/AdminJobsPage')).default
    const shown = await show(<AdminJobsPage />)
    await shown.press(jobs.new)
    const isOpen = () => shown.page.find((element) => element.getAttribute('class')?.includes('job-new') ?? false).getAttribute('aria-expanded') === 'true'
    return { ...shown, isOpen }
  }

  it('asks before it closes with text in it, and keeps the text on no', async () => {
    const { press, field, isOpen, asked, answer } = await open()
    await write(field(company), 'Acme')
    await press(common.close)
    expect(asked()).toBe(QUESTION)
    await answer(false)
    expect(asked()).toBeNull()
    expect(isOpen()).toBe(true)
    expect(field(company)?.value).toBe('Acme')
    await press(common.close)
    await answer(true)
    expect(isOpen()).toBe(false)
  })

  it('closes at once when nothing is written', async () => {
    const { press, isOpen, asked } = await open()
    await press(common.close)
    expect(isOpen()).toBe(false)
    expect(asked()).toBeNull()
  })

  it('closes at once when the application is saved', async () => {
    const { page, press, field, isOpen, asked } = await open()
    await write(field(company), 'Acme')
    await send('submit', page.find((element) => element.tagName === 'FORM'))
    await vi.waitFor(() => expect(page.textContent).toContain(jobs.saved))
    await press(common.close)
    expect(isOpen()).toBe(false)
    expect(asked()).toBeNull()
  })
})

describe('an interview', () => {
  const place = jobs.place
  const interview = (id: number, where: string) => ({ id, startsAt: '2026-01-01T10:00:00Z', kind: null, place: where, notes: null })
  const file: JobFile = { job: { id: 1 } as Job, events: [], interviews: [interview(1, 'Kontoret'), interview(2, 'Teams')] }

  async function open() {
    vi.stubGlobal('fetch', async () => Response.json(file))
    const { JobInterviews } = await import('./JobTimeline')
    const shown = await show(<JobInterviews file={file} />)
    const choose = (where: string) => click(shown.page.find((element) => element.tagName === 'BUTTON' && element.textContent.endsWith(where)))
    return { ...shown, choose }
  }

  it('asks before it closes with text in it, and keeps the text on no', async () => {
    const { press, field, asked, answer } = await open()
    await press(jobs.bookInterview)
    await write(field(place), 'Storgatan')
    await press(common.close)
    expect(asked()).toBe(QUESTION)
    await answer(false)
    expect(asked()).toBeNull()
    expect(field(place)?.value).toBe('Storgatan')
    await press(common.close)
    await answer(true)
    expect(field(place)).toBeUndefined()
  })

  it('does not ask when a new one is opened after the text was thrown away', async () => {
    const { press, field, asked, answer } = await open()
    await press(jobs.bookInterview)
    await write(field(place), 'Storgatan')
    await press(common.close)
    expect(asked()).toBe(QUESTION)
    await answer(true)
    await press(jobs.bookInterview)
    expect(field(place)?.value).toBe('')
    expect(asked()).toBeNull()
  })

  it('asks before another interview takes its place, but not when the same one is chosen again', async () => {
    const { choose, field, asked, answer } = await open()
    await choose('Kontoret')
    await write(field(place), 'Storgatan')
    await choose('Kontoret')
    expect(asked()).toBeNull()
    await choose('Teams')
    expect(asked()).toBe(QUESTION)
    await answer(false)
    expect(field(place)?.value).toBe('Storgatan')
    await choose('Teams')
    await answer(true)
    expect(field(place)?.value).toBe('Teams')
  })

  it('closes at once when nothing is changed, and when it is saved', async () => {
    const { page, choose, press, field, asked } = await open()
    await choose('Kontoret')
    await press(common.close)
    expect(field(place)).toBeUndefined()
    await choose('Kontoret')
    await write(field(place), 'Storgatan')
    await send('submit', page.find((element) => element.tagName === 'FORM'))
    await vi.waitFor(() => expect(field(place)).toBeUndefined())
    expect(asked()).toBeNull()
  })
})
