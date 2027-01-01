import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { click, installFakeDom, render } from '../../test/fakeDom'

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('navigator', { userAgent: '', sendBeacon: () => true })
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
  vi.stubGlobal('fetch', async () => Response.json({
    fetchedAt: '2026-01-01T10:00:00Z', stale: false, available: true,
    deploys: [{
      sha: '1aaaaaaaaa', shortSha: '1aaaaaa', message: 'Change 1', startedAt: '2026-01-01T09:00:00Z', durationSeconds: 120,
      outcome: 'SUCCEEDED', failedStep: null, url: null, repo: 'kson-portfolio-api', testsSeconds: 50, buildSeconds: 70,
    }],
  }))
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the button that switches the deploy view', () => {
  it('changes the view on the start page', async () => {
    const { setHomelabSettings } = await import('../homelab/viewChoice')
    setHomelabSettings({ visitorsCanSwitch: true })
    const HomelabSection = (await import('../homelab/HomelabSection')).default
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { page, unmount } = await render(
      <QueryClientProvider client={client}><HomelabSection summary={undefined} isPending error={null} sim={{}} /></QueryClientProvider>,
    )
    const button = () => page.find((element) => element.textContent === 'Byt deployvy' && element.tagName === 'BUTTON')

    await click(button())

    await vi.waitFor(async () => {
      await act(async () => {})
      expect(page.all().some((element) => element.getAttribute('class') === 'dv-pipe')).toBe(true)
    }, { timeout: 5000 })
    await unmount()
  })
})
