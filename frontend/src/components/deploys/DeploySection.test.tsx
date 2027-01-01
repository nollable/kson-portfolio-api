import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Deploy, DeployView } from '../../api/types'
import { click, installFakeDom, render } from '../../test/fakeDom'
import type { FakeElement } from '../../test/fakeDom'

const VIEWS: DeployView[] = ['ROCKETS', 'PIPELINE', 'LAUNCH', 'CALENDAR', 'LOG', 'CONTAINERS']

function deploy(n: number, overrides: Partial<Deploy> = {}): Deploy {
  return {
    sha: `${n}aaaaaaaaa`, shortSha: `${n}aaaaaa`, message: `Change ${n}`, startedAt: `2025-12-31T0${n}:00:00Z`, durationSeconds: 120,
    outcome: 'SUCCEEDED', failedStep: null, url: null, repo: 'kson-portfolio-api', testsSeconds: 50, buildSeconds: 70, ...overrides,
  }
}

let deploys: Deploy[]

beforeEach(() => {
  installFakeDom()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('navigator', { userAgent: '', sendBeacon: () => true })
  deploys = [deploy(3, { outcome: 'RUNNING' }), deploy(2, { outcome: 'CANCELLED' }), deploy(1)]
  vi.stubGlobal('fetch', async (url: string) => Response.json(url.endsWith('/calendar')
    ? { days: [{ day: '2025-12-31', count: 0 }, { day: '2026-01-01', count: 2 }] }
    : { fetchedAt: '2026-01-01T10:00:00Z', stale: false, available: true, deploys }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

/** Ritar vyn och väntar tills datan och vyns egen fil har kommit. */
async function show(view: DeployView, ready: string) {
  const DeploySection = (await import('./DeploySection')).default
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const { page, unmount } = await render(
    <QueryClientProvider client={client}><DeploySection view={view} action={<button type="button">Byt vy</button>} /></QueryClientProvider>,
  )
  await vi.waitFor(async () => {
    await act(async () => {})
    expect(page.textContent).toContain(ready)
  }, { timeout: 5000 })
  return { page, unmount }
}

const buttons = (page: FakeElement) => page.all().filter((element) => element.tagName === 'BUTTON')

describe('DeploySection', () => {
  it.each(VIEWS)('puts the action in the heading of %s', async (view) => {
    const { page, unmount } = await show(view, view === 'CALENDAR' ? '2 deployer' : 'Change 3')

    expect(buttons(page).some((button) => button.textContent === 'Byt vy')).toBe(true)
    await unmount()
  })

  it.each(['PIPELINE', 'LAUNCH', 'LOG', 'CONTAINERS'] as const)('shows the chosen deploy in the shared row of %s', async (view) => {
    const { page, unmount } = await show(view, 'Change 3')

    await click(page.find((element) => element.getAttribute('aria-label')?.startsWith('Change 1,') ?? false))

    const row = page.find((element) => element.getAttribute('class') === 'deploys-detail')
    expect(row.textContent).toContain('Change 1')
    expect(row.textContent).toContain('bygget tog 2m 00s')
    await unmount()
  })

  it.each([['sv', 'väntar'], ['en', 'waiting']])('says in %s that a running deploy is still to be published', async (language, word) => {
    const i18n = (await import('../../i18n')).default
    await i18n.changeLanguage(language)
    deploys = [deploy(1, { outcome: 'RUNNING' })]
    const { page, unmount } = await show('PIPELINE', 'Change 1')

    expect(page.find((element) => element.getAttribute('class') === 'dv-step waiting').textContent).toContain(word)
    await unmount()
    await i18n.changeLanguage('sv')
  })

  it('lists the newest deploy first in the log', async () => {
    const { page, unmount } = await show('LOG', 'Change 3')

    const messages = page.all().filter((element) => element.getAttribute('class') === 'dv-msg').map((element) => element.textContent)
    expect(messages).toEqual(['Change 3', 'Change 2', 'Change 1'])
    await unmount()
  })

  it('leaves the repository out of the log when there is only one', async () => {
    const { page, unmount } = await show('LOG', 'Change 3')

    expect(page.all().some((element) => element.getAttribute('class') === 'dv-repo')).toBe(false)
    await unmount()
  })

  it('names the repository in the log when there are several', async () => {
    deploys = [deploy(2, { repo: 'another-repo' }), deploy(1)]
    const { page, unmount } = await show('LOG', 'Change 2')

    expect(page.textContent).toContain('another-repo')
    await unmount()
  })

  it('gives a failed container a sign besides the colour', async () => {
    deploys = [deploy(1, { outcome: 'FAILED' })]
    const { page, unmount } = await show('CONTAINERS', 'Change 1')

    expect(page.find((element) => element.getAttribute('class') === 'dv-box FAILED').textContent).toContain('✕')
    await unmount()
  })

  it('has only today in the tab order of the calendar', async () => {
    const { page, unmount } = await show('CALENDAR', '2 deployer')

    const days = buttons(page).filter((button) => button.getAttribute('class')?.startsWith('dv-day'))
    expect(days.map((day) => day.getAttribute('tabindex'))).toEqual(['-1', '0'])
    await unmount()
  })

  it('shows the date and the count of the day that is pressed', async () => {
    const { page, unmount } = await show('CALENDAR', '2 deployer')

    await click(buttons(page).find((button) => button.getAttribute('class')?.startsWith('dv-day'))!)

    expect(page.find((element) => element.getAttribute('class') === 'dv-readout').textContent).toMatch(/31 dec.*: 0 deployer/)
    await unmount()
  })
})
