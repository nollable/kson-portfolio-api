import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  vi.resetModules()
  vi.stubGlobal('document', { documentElement: {}, querySelector: () => null })
  vi.stubGlobal('window', { location: { pathname: '/', search: '' }, matchMedia: () => ({ matches: false }) })
})
afterEach(() => vi.unstubAllGlobals())

const node = (id: string, displayName: string) => ({
  id, displayName, role: 'Webb', online: true, state: 'ONLINE', kind: 'PI', tempWarn: 65, onMap: true, cpuPercent: 10,
  tempC: 50, memPercent: 30, diskPercent: 40, containersRunning: 5, uptime: '3 d',
})

async function startPage(...nodes: ReturnType<typeof node>[]): Promise<string> {
  const client = new QueryClient()
  if (nodes.length > 0) client.setQueryData(['homelab'], { stale: false, nodes })
  return renderStartPage(client)
}

async function renderStartPage(client: QueryClient): Promise<string> {
  await (await import('../../i18n')).default.changeLanguage('sv')
  const HomePage = (await import('../../pages/HomePage')).default
  return renderToStaticMarkup(<QueryClientProvider client={client}><MemoryRouter><HomePage /></MemoryRouter></QueryClientProvider>)
}

describe('the overclock button', () => {
  it('namesTheMachine', async () => {
    expect(await startPage(node('homelab-pi5', 'Nya Pi:n'))).toContain('Överklocka Nya Pi:n')
  })

  it('isHiddenWhenTheMachineDoesNotExist', async () => {
    const html = await startPage(node('ha-pi4', 'HA Pi4'))
    expect(html).toContain('Dra ur HA Pi4')
    expect(html).not.toContain('Överklocka')
  })
})

describe('before the machines have arrived', () => {
  it('holdsTheRoomOfTwoMachinesWithoutNamingAny', async () => {
    const html = await startPage()
    const hidden = html.match(/<button type="button" class="tog" disabled="" style="visibility:hidden">[^<]*/g)
    expect(hidden?.map((b) => b.split('>')[1])).toEqual(['Dra ur 5i P', 'Dra ur 4i PAH', 'Överklocka 5i P'])
  })
})

describe('when the machines cannot be fetched', () => {
  it('holdsNoRoomBetweenTheButtons', async () => {
    const client = new QueryClient()
    await client.prefetchQuery({ queryKey: ['homelab'], queryFn: () => Promise.reject(new Error('503')), retry: false })

    const html = await renderStartPage(client)

    expect(html).toContain('Dra ur Router')
    expect(html).not.toContain('visibility:hidden')
  })
})
