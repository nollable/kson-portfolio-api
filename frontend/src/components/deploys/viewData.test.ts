import { describe, expect, it, vi } from 'vitest'
import type { Deploy } from '../../api/types'
import { toTimeline } from './deploys'
import { failedAt, flights, formatDay, level, moveDay, pipelineSteps, tookText } from './viewData'

// i18n skriver språket på <html> när den läses in.
vi.hoisted(() => {
  vi.stubGlobal('document', { documentElement: {}, title: '', querySelector: () => null })
})

const NOW = Date.parse('2026-01-01T10:00:00Z')

function timeline(overrides: Partial<Deploy> = {}) {
  const deploy: Deploy = {
    sha: 'abc1234def', shortSha: 'abc1234', message: 'A change', startedAt: '2026-01-01T09:00:00Z', durationSeconds: 120,
    outcome: 'SUCCEEDED', failedStep: null, url: null, repo: 'kson-portfolio-api', testsSeconds: 50, buildSeconds: 70, ...overrides,
  }
  return toTimeline({ fetchedAt: '2026-01-01T10:00:00Z', stale: false, available: true, deploys: [deploy] }, NOW)[0]
}

const states = (overrides: Partial<Deploy>) => pipelineSteps(timeline(overrides)).map((s) => s.state)

describe('pipelineSteps', () => {
  it('has every step done for a deploy that succeeded', () => {
    expect(states({})).toEqual(['done', 'done', 'done', 'done'])
  })

  it('keeps the steps but not the times when the times are unknown', () => {
    expect(pipelineSteps(timeline({ testsSeconds: null, buildSeconds: null })).map((s) => s.seconds)).toEqual([null, null, null, null])
  })

  it('puts the failure in the tests when nothing was built', () => {
    expect(states({ outcome: 'FAILED', buildSeconds: null })).toEqual(['done', 'failed', 'skipped', 'skipped'])
  })

  it('puts the failure in the build when the build has a time', () => {
    expect(states({ outcome: 'FAILED' })).toEqual(['done', 'done', 'failed', 'skipped'])
  })

  it('does not guess when neither the times nor the step name tell', () => {
    expect(states({ outcome: 'FAILED', testsSeconds: null, buildSeconds: null, failedStep: 'Set up job' }))
      .toEqual(['done', 'unknown', 'unknown', 'skipped'])
  })

  it('shows tests and build as running and publishing as waiting for a running deploy', () => {
    expect(states({ outcome: 'RUNNING', testsSeconds: null, buildSeconds: null })).toEqual(['done', 'running', 'running', 'waiting'])
  })

  it('shows tests and build as cancelled for a cancelled deploy', () => {
    expect(states({ outcome: 'CANCELLED', testsSeconds: null, buildSeconds: null })).toEqual(['done', 'cancelled', 'cancelled', 'skipped'])
  })
})

describe('failedAt', () => {
  it.each([
    ['Run docker/build-push-action@v6', 'build'],
    ['Build and test', 'tests'],
    ['Run npm run build', 'tests'],
  ])('reads %s as a failure in the %s', (failedStep, expected) => {
    expect(failedAt(timeline({ outcome: 'FAILED', testsSeconds: null, buildSeconds: null, failedStep }))).toBe(expected)
  })
})

describe('tookText', () => {
  it('says how long a finished deploy took', () => {
    expect(tookText(timeline())).toBe('bygget tog 2m 00s')
  })

  it('says nothing about the time of a running deploy', () => {
    expect(tookText(timeline({ outcome: 'RUNNING' }))).toBeNull()
  })

  it('says when a cancelled deploy was cancelled', () => {
    expect(tookText(timeline({ outcome: 'CANCELLED' }))).toBe('avbröts efter 2m 00s')
  })
})

describe('flights', () => {
  const heights = (...durations: number[]) => flights(durations.map((durationSeconds) => timeline({ durationSeconds })))

  it('measures the height against the longest deploy shown', () => {
    expect(heights(50, 100).map((f) => f.height)).toEqual([0.5, 1])
  })

  it('is not slow at exactly 25 percent over the median', () => {
    expect(heights(100, 100, 125).map((f) => f.slow)).toEqual([false, false, false])
  })

  it('is slow at more than 25 percent over the median', () => {
    expect(heights(100, 100, 126).map((f) => f.slow)).toEqual([false, false, true])
  })

  it('leaves a deploy that did not succeed on the ground and out of the median', () => {
    const result = flights([timeline({ durationSeconds: 100 }), timeline({ outcome: 'FAILED', durationSeconds: 900 })])

    expect(result).toEqual([{ height: 1, slow: false }, { height: 0, slow: false }])
  })
})

describe('the calendar', () => {
  it('writes the day as it is, without moving it to another time zone', () => {
    expect(formatDay('2026-01-01', 'sv')).toContain('1 jan')
  })

  it.each([[0, 0], [1, 1], [3, 2], [6, 3], [7, 4]])('colours %i deploys as level %i', (count, expected) => {
    expect(level(count)).toBe(expected)
  })

  it('moves a week to the side and a day up or down', () => {
    expect([moveDay(20, 'ArrowLeft', 140), moveDay(20, 'ArrowRight', 140), moveDay(20, 'ArrowUp', 140), moveDay(20, 'ArrowDown', 140)])
      .toEqual([13, 27, 19, 21])
  })

  it('stays put at the edge', () => {
    expect(moveDay(139, 'ArrowRight', 140)).toBe(139)
  })
})
