// Given fil: kartans layout och statuslogik. Ändra inte i tasks.
// Allt ritas i SVG:ns viewBox "0 0 1100 360". Procent för HTML-overlay = koordinat / bredd eller höjd.
import type { HomelabNode, HomelabSummary } from '../../api/types'
import i18n from '../../i18n'

export const MAP_WIDTH = 1100
export const MAP_HEIGHT = 360

export type Status = 'online' | 'offline' | 'unknown'
export type SpriteKind = 'laptop' | 'cloud' | 'router' | 'pi'
export type LinkKind = 'public' | 'lan'

/** En maskin i homelabben som ska synas på kartan. */
export interface MapMachine {
  /** Samma id som HomelabNode.id från API:t. */
  id: string
  label: string
  /** Mitten av spriten i viewBox. x är alltid 900, y väljer rad. */
  y: number
  /** true = besökare når den via tunneln (grön puls), false = bara LAN (blå puls). */
  public: boolean
}

/**
 * Maskinerna på kartan. Tredje Pi:n: lägg till en rad med y: 180 (mitten),
 * då ritas en rak kabel från routern. Fler än tre kräver ny layout.
 */
export const MAP_MACHINES: MapMachine[] = [
  { id: 'homelab-pi5', label: 'Pi 5', y: 90, public: true },
  { id: 'ha-pi4', label: 'HA Pi4', y: 270, public: false },
]

/** Fasta punkter på kartan. */
export const POS = {
  you: { x: 110, y: 180 },
  cloudflare: { x: 370, y: 180 },
  router: { x: 620, y: 180 },
  machineX: 900,
}

export const PATHS = {
  internet: 'M 150 180 H 330',
  tunnel: 'M 410 180 H 580',
  /** Hela vägen från routern till en maskin på rad y (pulsen går här). */
  machine: (y: number) => `M 660 180 H 760 V ${y} H 860`,
  /** Den gemensamma biten från routern till förgreningen. */
  trunk: 'M 660 180 H 760',
  /** Grenen från förgreningen till en maskin. Kablarna ritas som trunk + gren så att en nere maskin inte färgar den gemensamma biten. */
  branch: (y: number) => `M 760 180 V ${y} H 860`,
}

/** Simulerade avbrott från knapparna under kartan. Nyckel = maskin-id eller 'router'. */
export type Simulation = Record<string, boolean>

export interface LinkState {
  /** CSS-klass för kabeln: 'cable' eller 'cable down'. */
  cableClass: string
  /** CSS-klass för pulsen: 'pulse', 'pulse lan', 'pulse warn' eller 'pulse off'. */
  pulseClass: string
  /** Inline-stil för pulsens fart, t.ex. { animationDuration: '2.71s' }. */
  pulseStyle: { animationDuration: string }
}

export interface MachineState {
  machine: MapMachine
  node: HomelabNode | null
  status: Status
  /** Text under spriten, t.ex. 'ONLINE · 18% CPU', 'OFFLINE', 'INGEN KONTAKT', '...'. */
  statusText: string
  link: LinkState
}

export interface MapState {
  routerStatus: Status
  siteUp: boolean
  internet: LinkState
  tunnel: LinkState
  /** CSS-klass för den gemensamma kabeln routern → förgreningen. */
  trunkClass: string
  machines: MachineState[]
}

/** Pulsen går snabbare ju högre CPU: 3.2 s vid 0 %, 0.5 s vid 100 %. */
export function pulseDuration(cpuPercent: number | null): string {
  const cpu = cpuPercent ?? 10
  return `${(3.2 - (cpu / 100) * 2.7).toFixed(2)}s`
}

function link(up: boolean, cpu: number | null, variant: '' | 'lan' | 'warn'): LinkState {
  return {
    cableClass: up ? 'cable' : 'cable down',
    pulseClass: !up ? 'pulse off' : variant ? `pulse ${variant}` : 'pulse',
    pulseStyle: { animationDuration: pulseDuration(cpu) },
  }
}

export function statusClass(status: Status): string {
  if (status === 'online') return 'st'
  if (status === 'offline') return 'st off'
  return 'st unknown'
}

/**
 * Räknar fram allt kartan ska visa.
 * - summary saknas (laddar eller fel): maskinerna blir 'unknown', utom den publika som serverade sidan.
 * - Cloudflare räknas alltid som uppe (sidan laddades ju).
 * - Routern är uppe om någon maskin svarar och den inte är simulerat urdragen.
 */
export function deriveMap(summary: HomelabSummary | undefined, sim: Simulation): MapState {
  const routerSimOff = !!sim.router

  const machinesRaw = MAP_MACHINES.map((machine) => {
    const node = summary?.nodes.find((n) => n.id === machine.id) ?? null
    let real: Status
    if (node) real = node.online ? 'online' : 'offline'
    else real = machine.public ? 'online' : 'unknown'
    return { machine, node, real }
  })

  const anyOnline = machinesRaw.some((m) => m.real === 'online')
  const routerStatus: Status = routerSimOff ? 'offline' : anyOnline ? 'online' : 'unknown'

  const machines: MachineState[] = machinesRaw.map(({ machine, node, real }) => {
    let status: Status = real
    let statusText: string
    if (routerSimOff) {
      status = 'offline'
      statusText = i18n.t('map.noContact')
    } else if (sim[machine.id]) {
      status = 'offline'
      statusText = 'OFFLINE'
    } else if (real === 'online') {
      statusText = node?.cpuPercent != null ? `ONLINE · ${Math.round(node.cpuPercent)}% CPU` : 'ONLINE'
    } else if (real === 'offline') {
      statusText = 'OFFLINE'
    } else {
      statusText = '...'
    }
    const up = routerStatus === 'online' && status === 'online'
    return {
      machine,
      node,
      status,
      statusText,
      link: link(up, node?.cpuPercent ?? null, machine.public ? '' : 'lan'),
    }
  })

  const publicMachine = machines.find((m) => m.machine.public)
  const siteUp = routerStatus === 'online' && publicMachine?.status === 'online'
  const publicCpu = publicMachine?.node?.cpuPercent ?? null

  return {
    routerStatus,
    siteUp,
    internet: link(true, publicCpu, siteUp ? '' : 'warn'),
    tunnel: link(siteUp, publicCpu, ''),
    trunkClass: routerStatus === 'online' && machines.some((m) => m.status === 'online') ? 'cable' : 'cable down',
    machines,
  }
}

/** Raderna i hover-rutan för en punkt på kartan. */
export interface TooltipContent {
  name: string
  status: Status
  statusText: string
  rows: { key: string; value: string }[]
}

export function tooltipFor(id: string, map: MapState): TooltipContent | null {
  if (id === 'you') {
    return {
      name: i18n.t('map.you'), status: 'online', statusText: i18n.t('map.visitor'),
      rows: [{ key: i18n.t('map.tip.route'), value: 'Cloudflare → Pi 5' }, { key: i18n.t('map.tip.response'), value: map.siteUp ? i18n.t('map.tip.site') : 'Timeout' }],
    }
  }
  if (id === 'cloudflare') {
    return {
      name: 'Cloudflare', status: 'online', statusText: 'ONLINE',
      rows: [
        { key: i18n.t('map.tip.role'), value: i18n.t('map.tip.cloudflareRole') },
        { key: i18n.t('map.tip.openPorts'), value: '0' },
        { key: i18n.t('map.tip.response'), value: map.siteUp ? i18n.t('map.tip.site') : i18n.t('map.tip.errorPage') },
      ],
    }
  }
  if (id === 'router') {
    return {
      name: 'Router', status: map.routerStatus, statusText: map.routerStatus.toUpperCase(),
      rows: [{ key: i18n.t('map.tip.network'), value: i18n.t('map.tip.homeLan') }, { key: i18n.t('map.tip.machines'), value: String(map.machines.length) }],
    }
  }
  const m = map.machines.find((x) => x.machine.id === id)
  if (!m) return null
  const n = m.node
  const rows = [
    { key: i18n.t('map.tip.access'), value: m.machine.public ? i18n.t('map.tip.public') : i18n.t('map.tip.tailscale') },
    { key: 'CPU', value: n?.cpuPercent != null ? `${Math.round(n.cpuPercent)}%` : '–' },
    { key: 'Temp', value: n?.tempC != null ? `${Math.round(n.tempC)}°` : '–' },
    { key: i18n.t('homelab.containers'), value: n?.containersRunning != null ? String(n.containersRunning) : '–' },
  ]
  return { name: m.machine.label, status: m.status, statusText: m.statusText, rows }
}

/** Var hover-rutan ska ligga, som inline-stil relativt kartans wrapper. */
export function tooltipPosition(id: string): { left: string; top: string; transform: string } {
  const pct = (x: number, y: number) => ({ left: `${(x / MAP_WIDTH) * 100}%`, top: `${(y / MAP_HEIGHT) * 100}%` })
  if (id === 'you') {
    // Längst till vänster: rutan ligger åt höger så den inte hamnar utanför kartan.
    const p = pct(POS.you.x, POS.you.y)
    return { left: `calc(${p.left} - 40px)`, top: `calc(${p.top} - 52px)`, transform: 'translate(0, -100%)' }
  }
  const machine = MAP_MACHINES.find((m) => m.id === id)
  if (machine) {
    const p = pct(POS.machineX, machine.y)
    return { left: `calc(${p.left} - 56px)`, top: p.top, transform: 'translate(-100%, -50%)' }
  }
  const point = id === 'you' ? POS.you : id === 'cloudflare' ? POS.cloudflare : POS.router
  const p = pct(point.x, point.y)
  return { left: p.left, top: `calc(${p.top} - 52px)`, transform: 'translate(-50%, -100%)' }
}

/** Klickytorna (knappar) ovanpå kartan, i procent. */
export function hotspots(): { id: string; label: string; left: string; top: string }[] {
  const pct = (x: number, y: number) => ({ left: `${(x / MAP_WIDTH) * 100}%`, top: `${(y / MAP_HEIGHT) * 100}%` })
  return [
    { id: 'you', label: i18n.t('map.you'), ...pct(POS.you.x, POS.you.y) },
    { id: 'cloudflare', label: 'Cloudflare', ...pct(POS.cloudflare.x, POS.cloudflare.y) },
    { id: 'router', label: 'Router', ...pct(POS.router.x, POS.router.y) },
    ...MAP_MACHINES.map((m) => ({ id: m.id, label: m.label, ...pct(POS.machineX, m.y) })),
  ]
}

/** Status för ett maskinkort i Homelab-sektionen, med hänsyn till simulerade avbrott. */
export function cardStatus(node: HomelabNode, sim: Simulation): { status: Status; statusText: string } {
  if (sim.router) return { status: 'offline', statusText: i18n.t('map.noContact') }
  if (sim[node.id] || !node.online) return { status: 'offline', statusText: 'OFFLINE' }
  return { status: 'online', statusText: 'ONLINE' }
}

/** Knapparna under kartan: en per maskin på kartan plus routern. */
export function simulationTargets(): { id: string; label: string }[] {
  return [...MAP_MACHINES.map((m) => ({ id: m.id, label: m.label })), { id: 'router', label: 'Router' }]
}
