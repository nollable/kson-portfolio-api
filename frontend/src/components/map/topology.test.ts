import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { HomelabNode, HomelabSummary } from '../../api/types'
import { installFakeDom } from '../../test/fakeDom'

let map: typeof import('./topology')
let layout: typeof import('./layout')

beforeAll(async () => {
  installFakeDom()
  await (await import('../../i18n')).default.changeLanguage('sv')
  map = await import('./topology')
  layout = await import('./layout')
})
afterAll(() => vi.unstubAllGlobals())

const node = (over: Partial<HomelabNode> = {}): HomelabNode => ({
  id: 'homelab-pi5', displayName: 'Homelab Pi5', role: 'Webb', roleEn: null, kind: 'PI', state: 'ONLINE', tempWarn: 65,
  onMap: true, online: true, cpuPercent: 18, memPercent: 30, diskPercent: 40, tempC: 50, load1: 1, uptime: '3 d',
  containersRunning: 5, lastSeen: null, ...over,
})
const ha = node({ id: 'ha-pi4', displayName: 'HA Pi4' })
const summary = (...nodes: HomelabNode[]): HomelabSummary => ({
  status: 'ONLINE', fetchedAt: '2026-01-01T10:00:00Z', stale: false, sensors: [], cluster: null, nodes,
})
const many = (count: number) => summary(...Array.from({ length: count }, (_, i) => node({ id: `m${i}`, displayName: `M${i}` })))

describe('the machines on the map', () => {
  it('looksAsBeforeWithTheTwoMachinesOfToday', () => {
    const state = map.deriveMap(summary(node(), ha), {})
    expect(state.machines.map((m) => [m.machine.label, m.machine.public, m.statusText])).toEqual([
      ['Pi 5', true, 'ONLINE · 18% CPU'], ['HA Pi4', false, 'ONLINE · 18% CPU'],
    ])
    const flat = layout.mapLayout(false, 2, 0)
    expect([flat.height, flat.machine(0), flat.machine(1)]).toEqual([360, { x: 900, y: 90 }, { x: 900, y: 270 }])
    expect(flat.paths.machine(1)).toBe('M 660 180 H 760 V 270 H 860')
    expect(flat.texts.lan).toMatchObject({ x: 817, y: 258 })
    const tall = layout.mapLayout(true, 2, 0)
    expect([tall.height, tall.machine(0), tall.machine(1)]).toEqual([740, { x: 100, y: 640 }, { x: 300, y: 640 }])
    expect(tall.paths.machine(0)).toBe('M 200 510 V 550 H 100 V 600')
    expect(tall.smokeAt).toEqual({ left: 25, top: 80 })
  })

  it('drawsOnlyTheMachinesMarkedForTheMap', () => {
    const state = map.deriveMap(summary(node(), node({ id: 'b', onMap: false })), {})
    expect(state.machines.map((m) => m.machine.id)).toEqual(['homelab-pi5'])
    expect(state.machineCount).toBe(2)
  })

  it('drawsTheFirstFourOfFive', () => {
    expect(map.deriveMap(many(5), {}).machines.map((m) => m.machine.id)).toEqual(['m0', 'm1', 'm2', 'm3'])
  })

  it.each([1, 2, 3, 4])('spreads%iMachinesEvenlyWithoutOverlap', (count) => {
    for (const vertical of [false, true]) {
      const l = layout.mapLayout(vertical, count)
      const spots = Array.from({ length: count }, (_, i) => l.machine(i))
      // 130 rymmer figuren (64) och de två textraderna under den.
      for (const a of spots) for (const b of spots) if (a !== b) expect(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y))).toBeGreaterThanOrEqual(130)
      for (const s of spots) expect(s.y + l.statusDy + 8).toBeLessThanOrEqual(l.height)
    }
    const ys = Array.from({ length: count }, (_, i) => layout.mapLayout(false, count).machine(i).y)
    expect(new Set(ys.slice(1).map((y, i) => y - ys[i])).size).toBeLessThanOrEqual(1)
  })

  it('drawsNoMachineBeforeTheSummaryHasArrived', () => {
    const state = map.deriveMap(undefined, {})
    expect([state.machines, state.siteUp, state.routerStatus, state.publicName]).toEqual([[], true, 'online', null])
  })

  it('usesTheNameFromAdminAfterARename', () => {
    expect(map.deriveMap(summary(node({ displayName: 'Nya Pi:n' })), {}).machines[0].machine.label).toBe('Nya Pi:n')
  })

  it('saysThatASleepingMachineRests', () => {
    const state = map.deriveMap(summary(node(), node({ id: 'b', online: false, state: 'RESTING' })), {})
    expect(state.machines[1]).toMatchObject({ status: 'resting', statusText: 'VILAR', link: { cableClass: 'cable' } })
  })

  it('keepsTheSiteUpWhenThePublicMachineIsNotShown', () => {
    expect(map.deriveMap(summary(ha), {}).siteUp).toBe(true)
  })

  const restingOne = node({ id: 'b', online: false, state: 'RESTING' })
  const downOne = node({ id: 'b', online: false, state: 'OFFLINE' })

  it.each([
    ['noVisibleMachine', summary()],
    ['onlyARestingOne', summary(restingOne)],
    ['onlyOneThatIsDown', summary(downOne)],
  ])('keepsTheSiteUpWithoutThePublicMachineAnd%s', (_, answer) => {
    const state = map.deriveMap(answer, {})
    expect([state.routerStatus, state.siteUp, state.tunnel.cableClass, state.internet.pulseClass]).toEqual(['online', true, 'cable', 'pulse'])
    expect(map.tooltipFor('you', state)?.rows[1].value).toBe('Sidan')
  })

  it('stillTakesTheSiteDownWhenTheRouterIsUnplugged', () => {
    expect(map.deriveMap(summary(), { router: true }).siteUp).toBe(false)
  })

  it('doesNotShowABrokenCableWhenTheOnlyMachineRests', () => {
    expect(map.deriveMap(summary(restingOne), {}).trunkClass).toBe('cable')
    expect(map.deriveMap(summary(downOne), {}).trunkClass).toBe('cable down')
  })

  it('takesTheSiteDownWhenThePublicMachineIsUnplugged', () => {
    expect(map.deriveMap(summary(node({ onMap: false }), ha), { 'homelab-pi5': true }).siteUp).toBe(false)
  })

  it('hasOneUnplugButtonPerMachineAndOneForTheRouter', () => {
    expect(map.simulationTargets(map.deriveMap(summary(node(), ha), {})).map((t) => t.label)).toEqual(['Pi 5', 'HA Pi4', 'Router'])
  })
})
