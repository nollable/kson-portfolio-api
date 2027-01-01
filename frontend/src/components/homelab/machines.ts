// Gemensamma regler för alla maskinvyer: läge, statustext och färger. Vyerna räknar inte ut något av det själva.
import type { HomelabNode, MachineKind } from '../../api/types'
import i18n from '../../i18n'
import type { Simulation } from '../map/topology'
import { gaugeColor } from './gaugeMath'

export type MachineState = 'online' | 'offline' | 'resting'

/** Temperaturen mot maskinens egen gräns: varm från tempWarn, het från tempWarn + 15. */
export type TempLevel = 'calm' | 'warm' | 'hot'

export const DEFAULT_TEMP_WARN = 65
export const HOT_ABOVE_WARN = 15

/**
 * En maskin så som vyerna ritar den, med simulerade avbrott inräknade. Är den inte online är alla mätvärden null,
 * så att en vy aldrig kan visa gamla siffror för en maskin som är nere.
 */
export interface Machine {
  id: string
  name: string
  role: string
  kind: MachineKind
  state: MachineState
  statusText: string
  tempWarn: number
  cpu: number | null
  mem: number | null
  disk: number | null
  temp: number | null
  containers: number | null
  uptime: string | null
}

function stateOf(node: HomelabNode, sim: Simulation): MachineState {
  if (sim.router || sim[node.id]) return 'offline'
  if (node.online) return 'online'
  return node.state === 'RESTING' ? 'resting' : 'offline'
}

function statusTextOf(state: MachineState, sim: Simulation): string {
  if (sim.router) return i18n.t('map.noContact')
  if (state === 'resting') return i18n.t('homelab.resting')
  return state === 'online' ? 'ONLINE' : 'OFFLINE'
}

export function toMachines(nodes: HomelabNode[], sim: Simulation = {}): Machine[] {
  const english = i18n.language === 'en'
  return nodes.map((node) => {
    const state = stateOf(node, sim)
    const on = state === 'online'
    return {
      id: node.id,
      name: node.displayName,
      role: (english && node.roleEn) || node.role,
      kind: node.kind ?? 'PI',
      state,
      statusText: statusTextOf(state, sim),
      tempWarn: node.tempWarn ?? DEFAULT_TEMP_WARN,
      cpu: on ? node.cpuPercent : null,
      mem: on ? node.memPercent : null,
      disk: on ? node.diskPercent : null,
      temp: on ? node.tempC : null,
      containers: on ? node.containersRunning : null,
      uptime: on ? node.uptime : null,
    }
  })
}

export function statusClass(state: MachineState): string {
  if (state === 'online') return 'st'
  return state === 'offline' ? 'st off' : 'st rest'
}

export function tempLevel(temp: number | null, tempWarn: number): TempLevel {
  if (temp === null || temp < tempWarn) return 'calm'
  return temp < tempWarn + HOT_ABOVE_WARN ? 'warm' : 'hot'
}

const TEMP_COLORS: Record<TempLevel, string> = { calm: 'var(--ok)', warm: 'var(--warn)', hot: 'var(--danger)' }

export function tempColor(temp: number | null, tempWarn: number): string {
  return temp === null ? 'var(--muted)' : TEMP_COLORS[tempLevel(temp, tempWarn)]
}

/** CPU och RAM. */
export function loadColor(percent: number | null): string {
  return percent === null ? 'var(--muted)' : gaugeColor(percent)
}

/** En hel maskins färg: temperaturen när den svarar, annars läget. */
export function machineColor(machine: Machine): string {
  if (machine.state === 'offline') return 'var(--danger)'
  if (machine.state === 'resting') return 'var(--lan)'
  return machine.temp === null ? 'var(--ok)' : tempColor(machine.temp, machine.tempWarn)
}

export const percentText = (value: number | null): string => (value === null ? '–' : `${Math.round(value)}%`)

export const tempText = (value: number | null): string => (value === null ? '–' : `${Math.round(value)}°`)
