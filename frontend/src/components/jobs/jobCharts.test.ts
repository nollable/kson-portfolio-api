import { describe, expect, it, vi } from 'vitest'
import type { Job, JobStatus } from '../../api/jobs'

// i18n sätter språket på sidan när den laddas.
vi.hoisted(() => vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }))

import { byStatus, daysSinceLast, monthRates, replyTimes, splitReplies, toFollowUp, topSlices } from './jobCharts'

const TODAY = '2026-12-27'
let id = 0
const job = (appliedOn: string, status: JobStatus = 'SENT', more: Partial<Job> = {}) =>
  ({ id: ++id, appliedOn, status, reached: status === 'SENT' ? ['SENT'] : ['SENT', status], repliedOn: null, ...more }) as Job

describe('the replies', () => {
  it('counts a no after an interview as positive, and splits every reply in exactly one of the two', () => {
    const jobs = [job(TODAY), job(TODAY, 'REJECTED'), job(TODAY, 'REJECTED', { reached: ['SENT', 'INTERVIEW', 'REJECTED'] }), job(TODAY, 'GHOSTED')]
    expect(splitReplies(jobs)).toEqual({ positive: 1, onlyNo: 1 })
  })

  it('leaves out replies on the day of the application, which is what the import sets', () => {
    const replied = (day: string) => job('2026-12-01', 'REJECTED', { repliedOn: day })
    const times = replyTimes([replied('2026-12-01'), replied('2026-12-04'), replied('2026-12-05'), replied('2026-12-21'), job('2026-12-01')])
    expect(times.known).toBe(3)
    expect(times.median).toBe(4)
    expect(times.buckets.map((b) => b.count)).toEqual([1, 1, 0, 1, 0])
  })

  it('takes the middle of the two in the middle, and has no median without replies', () => {
    const after = (day: string) => job('2026-12-01', 'REPLIED', { repliedOn: day })
    expect(replyTimes([after('2026-12-03'), after('2026-12-09')]).median).toBe(5)
    expect(replyTimes([]).median).toBeNull()
  })
})

describe('time to follow up', () => {
  it('has the ones that waited 14 days or more, the oldest first', () => {
    const jobs = [job('2026-12-13'), job('2026-12-14'), job('2026-12-01'), job('2026-12-01', 'REJECTED'), job('2026-10-01', 'GHOSTED')]
    expect(toFollowUp(jobs, TODAY).map((f) => f.days)).toEqual([26, 14])
  })
})

describe('the numbers', () => {
  it('counts the days since the last application, but not from one in the future', () => {
    expect(daysSinceLast([job('2026-12-20'), job('2026-12-24'), job('2027-01-02')], TODAY)).toBe(3)
    expect(daysSinceLast([], TODAY)).toBeNull()
  })

  it('has every month from the first application, also over new year and those without any', () => {
    const months = monthRates([job('2026-11-30', 'REJECTED'), job('2027-01-02', 'REPLIED'), job('2027-01-03')], '2027-01-10', 12)
    expect(months).toEqual([
      { month: '2026-11', sent: 1, replied: 1, positive: 0 },
      { month: '2026-12', sent: 0, replied: 0, positive: 0 },
      { month: '2027-01', sent: 2, replied: 1, positive: 1 },
    ])
  })
})

describe('the circle', () => {
  const rows = (...sent: number[]) => sent.map((n, i) => ({ label: `g${i}`, sent: n, replied: 0, interviewed: 0, offered: 0 }))
  const colors = ['a', 'b', 'c', 'd', 'e']
  const rest = { label: 'Övrigt', color: 'x' }

  it('has the five largest groups and the rest together, with nothing lost', () => {
    const slices = topSlices(rows(9, 8, 7, 6, 5, 2, 1), colors, rest)
    expect(slices.map((s) => s.count)).toEqual([9, 8, 7, 6, 5, 3])
    expect(slices.at(-1)?.label).toBe('Övrigt')
  })

  it('has no rest when all the groups have a colour', () => {
    expect(topSlices(rows(5, 4, 3, 2, 1), colors, rest).map((s) => s.color)).toEqual(colors)
  })

  it('leaves out statuses that no application has', () => {
    expect(byStatus([job(TODAY), job(TODAY), job(TODAY, 'OFFER')])).toEqual([{ status: 'SENT', count: 2 }, { status: 'OFFER', count: 1 }])
  })
})
