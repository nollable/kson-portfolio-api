import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement } from 'react'
import { installFakeDom } from '../../test/fakeDom'

const trackClick = vi.hoisted(() => vi.fn())
vi.mock('../../api/stats', () => ({ trackClick }))

beforeEach(() => {
  vi.resetModules()
  installFakeDom()
})
afterEach(() => vi.unstubAllGlobals())

describe('switching views', () => {
  it.each([
    ['useViewChoice', 'fun:view:machines'],
    ['useDeployViewChoice', 'fun:view:deploys'],
  ] as const)('is counted by %s', async (hook, target) => {
    const choices = await import('./viewChoice')
    const { createRoot } = await import('react-dom/client')
    let next = () => {}
    function Probe() {
      next = choices[hook]().next
      return null
    }
    const root = createRoot(document.createElement('div'))
    await act(async () => root.render(createElement(Probe)))
    await act(async () => next())
    expect(trackClick).toHaveBeenLastCalledWith(target)
    await act(async () => root.unmount())
  })
})
