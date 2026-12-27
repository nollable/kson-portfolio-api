import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Job, JobStatus } from '../../api/jobs'
import admin from '../../i18n/locales/admin.sv.json'
import { click, type FakeElement, installFakeDom, render } from '../../test/fakeDom'

let unmount = async () => {}

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers({ now: new Date('2026-12-27T12:00:00Z') })
  installFakeDom()
})

afterEach(async () => {
  await unmount()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const { stats, status } = admin.jobs
const job = (id: number, now: JobStatus, more: Partial<Job> = {}) => ({
  id, company: `Företag ${id}`, role: 'Javautvecklare', source: 'LinkedIn', appliedOn: '2026-12-10', location: null, technologies: [],
  status: now, reached: ['SENT', now], repliedOn: null, nextInterview: null, ...more,
}) as unknown as Job

async function show(jobs: Job[]) {
  const { MemoryRouter } = await import('react-router')
  const JobStats = (await import('./JobStats')).default
  const onShow = vi.fn<(status: JobStatus) => void>()
  const rendered = await render(<MemoryRouter><JobStats jobs={jobs} onShow={onShow} /></MemoryRouter>)
  unmount = rendered.unmount
  const card = (title: string) => rendered.page.find((e) => e.tagName === 'SECTION' && e.find((h) => h.tagName === 'H2').textContent.startsWith(title))
  const button = (inside: FakeElement, text: string) => inside.find((e) => e.tagName === 'BUTTON' && e.textContent.startsWith(text))
  return { card, button, onShow }
}

describe('the statistics', () => {
  it('opens the list for the status that is pressed in the circle', async () => {
    const { card, button, onShow } = await show([job(1, 'SENT'), job(2, 'REJECTED'), job(3, 'REJECTED')])
    await click(button(card(stats.now), status.REJECTED))
    expect(onShow.mock.calls).toEqual([['REJECTED']])
  })

  it('links to the applications to follow up, and shows five until one asks for all', async () => {
    const { card, button } = await show(Array.from({ length: 7 }, (_, i) => job(i + 1, 'SENT')))
    const links = () => card(stats.followUp).all().filter((e) => e.tagName === 'A').map((e) => e.getAttribute('href'))
    expect(links()).toHaveLength(5)
    expect(links()[0]).toBe('/admin/jobs/1')
    await click(button(card(stats.followUp), 'Visa alla 7'))
    expect(links()).toHaveLength(7)
  })

  it('changes between the circle and the table', async () => {
    const { card, button } = await show([job(1, 'SENT')])
    const tables = () => card(stats.bySource).all().filter((e) => e.tagName === 'TABLE').length
    expect(tables()).toBe(0)
    await click(button(card(stats.bySource), stats.table))
    expect(tables()).toBe(1)
  })
})
