import { renderToStaticMarkup } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ComponentType } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { HomelabNode } from '../../api/types'
import { chartPaths, indexAt, runs } from './curves'
import { tempColor, tempLevel, toMachines } from './machines'
import type { MachineViewProps } from './MachineViews'
import { DEPLOY_VIEWS, HOMELAB_VIEWS, readHomelabSettings } from './viewChoice'
import CurvesView from './views/CurvesView'
import GaugesView from './views/GaugesView'
import OrbitView from './views/OrbitView'
import PixelView from './views/PixelView'
import RackView from './views/RackView'
import TachoView from './views/TachoView'
import TerminalView from './views/TerminalView'
import TilesView from './views/TilesView'

// i18n sätter <html lang> när det startar.
vi.hoisted(() => { vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }) })

const node = (over: Partial<HomelabNode> = {}): HomelabNode => ({
  id: 'a', displayName: 'Alfa', role: 'Webb', roleEn: null, kind: 'PI', state: 'ONLINE', tempWarn: 65, onMap: true, online: true,
  cpuPercent: 10, memPercent: 30, diskPercent: 40, tempC: 50, load1: 1, uptime: '3 d', containersRunning: 5, lastSeen: null,
  ...over,
})
const resting = node({ id: 'b', displayName: 'Beta', kind: 'LAPTOP', state: 'RESTING', online: false })
const offline = node({ id: 'c', displayName: 'Gamma', kind: 'SERVER', state: 'OFFLINE', online: false })
const noTemp = node({ id: 'd', displayName: 'Ett mycket långt namn på en maskin', tempC: null })

/** count maskiner med alla tre lägena, en utan temperatur och ett långt namn. */
const nodes = (count: number): HomelabNode[] =>
  Array.from({ length: count }, (_, i) => ({ ...[node(), resting, offline, noTemp][i % 4], id: `m${i}` }))

const VIEWS: Record<string, ComponentType<MachineViewProps>> = {
  GAUGES: GaugesView, RACK: RackView, TERMINAL: TerminalView, CURVES: CurvesView,
  PIXEL: PixelView, TILES: TilesView, TACHO: TachoView, ORBIT: OrbitView,
}

function render(View: ComponentType<MachineViewProps>, list: HomelabNode[]) {
  const client = new QueryClient()
  client.setQueryData(['homelab-history'], {
    nodes: list.map((n) => ({ id: n.id, displayName: n.displayName, points: [{ at: '2026-01-01T10:00:00Z', cpuPercent: 10, tempC: 50, memPercent: 30 }] })),
  })
  return renderToStaticMarkup(<QueryClientProvider client={client}><View machines={toMachines(list)} /></QueryClientProvider>)
}

describe('toMachines', () => {
  it('namesASleepingMachineResting', () => {
    expect(toMachines([resting])[0]).toMatchObject({ state: 'resting', statusText: 'VILAR', cpu: null, temp: null })
  })

  it('takesDownAnUnpluggedMachine', () => {
    expect(toMachines([node()], { a: true })[0]).toMatchObject({ state: 'offline', statusText: 'OFFLINE', cpu: null })
  })

  it('takesDownEveryMachineWithoutTheRouter', () => {
    expect(toMachines([node(), resting], { router: true }).map((m) => m.statusText)).toEqual(['INGEN KONTAKT', 'INGEN KONTAKT'])
  })
})

describe('temperature', () => {
  it('isWarmFromTheMachinesOwnLimit', () => {
    expect([tempLevel(79, 80), tempLevel(80, 80)]).toEqual(['calm', 'warm'])
  })

  it('isHotFifteenDegreesAboveTheLimit', () => {
    expect([tempLevel(79, 65), tempLevel(80, 65)]).toEqual(['warm', 'hot'])
  })

  it('colorsByLevel', () => {
    expect([tempColor(50, 65), tempColor(70, 65), tempColor(90, 65)]).toEqual(['var(--ok)', 'var(--warn)', 'var(--danger)'])
  })
})

describe('machine views', () => {
  it('haveOneComponentPerView', () => {
    expect(Object.keys(VIEWS)).toEqual([...HOMELAB_VIEWS])
  })

  it.each(Object.keys(VIEWS).flatMap((view) => [1, 2, 6, 12].map((count) => [view, count] as const)))(
    '%sShows%iMachines', (view, count) => {
      const html = render(VIEWS[view], nodes(count))
      for (const machine of nodes(count)) expect(html).toContain(machine.displayName)
      expect(html).not.toContain('NaN')
    })

  it.each(Object.keys(VIEWS).filter((view) => view !== 'PIXEL'))('%sSaysRestingAndOfflineInText', (view) => {
    const html = render(VIEWS[view], [resting, offline])
    expect(html).toContain('VILAR')
    expect(html).toContain('OFFLINE')
  })

  it('PIXELSaysSleepingAndNoAnswerInText', () => {
    const html = render(PixelView, [resting, offline])
    expect(html).toContain('sover')
    expect(html).toContain('svarar inte')
  })

  it.each(['RACK', 'TERMINAL', 'CURVES', 'PIXEL', 'TILES', 'TACHO', 'ORBIT'])('%sMarksAHotMachineWithMoreThanColor', (view) => {
    expect(render(VIEWS[view], [node({ tempC: 85 })])).toContain('het')
  })
})

describe('curves', () => {
  it('breaksTheLineAtAGap', () => {
    expect(runs([1, 2, null, 3])).toEqual([[0, 1], [3]])
    expect(chartPaths([1, 2, null, 3]).line.match(/M/g)).toHaveLength(2)
  })

  it('drawsNothingWithoutValues', () => {
    expect(chartPaths([null, null])).toEqual({ line: '', area: '' })
  })

  it('picksTheNearestPoint', () => {
    expect([indexAt(-1, 96), indexAt(0.5, 3), indexAt(2, 96)]).toEqual([0, 1, 95])
  })
})

describe('view choice', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }) })

  it('fallsBackToTodaysViews', () => {
    expect(readHomelabSettings({ view: 'NOPE' as never })).toEqual({ view: 'GAUGES', deployView: 'ROCKETS', visitorsCanSwitch: false })
  })

  /** Det ramen får veta, ritad på servern. */
  async function chosen(canSwitch: boolean, storage: Pick<Storage, 'getItem'>) {
    vi.resetModules()
    vi.stubGlobal('localStorage', storage)
    const choice = await import('./viewChoice')
    choice.setHomelabSettings({ view: 'RACK', deployView: 'LOG', visitorsCanSwitch: canSwitch })
    function Probe() {
      return <>{choice.useViewChoice().view} {choice.useDeployViewChoice().view}</>
    }
    return renderToStaticMarkup(<Probe />)
  }
  const saved = { getItem: (key: string) => (key === 'homelab-view' ? 'ORBIT' : DEPLOY_VIEWS[1]) }

  it('usesTheVisitorsSavedChoice', async () => {
    expect(await chosen(true, saved)).toBe('ORBIT PIPELINE')
  })

  it('ignoresTheSavedChoiceWhenSwitchingIsOff', async () => {
    expect(await chosen(false, saved)).toBe('RACK LOG')
  })

  it('worksWhenStorageIsBlocked', async () => {
    expect(await chosen(true, { getItem: () => { throw new Error('blocked') } })).toBe('RACK LOG')
  })
})
