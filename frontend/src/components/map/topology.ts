// Kartans innehåll och statuslogik. Var saker ritas står i layout.ts.
import type { HomelabNode, HomelabSummary, MachineKind } from '../../api/types'
import i18n from '../../i18n'

export type Status = 'online' | 'offline' | 'resting' | 'unknown'
export type SpriteKind = 'laptop' | 'cloud' | 'router' | 'pi'
export type LinkKind = 'public' | 'lan'

/** Så många maskiner ryms på kartan. Är fler markerade ritas de första, i adminlistans ordning. */
export const MAX_ON_MAP = 4

/** Maskinen som serverar sidan: besökare når den via tunneln (grön puls), de andra finns bara på LAN (blå puls). */
export const PUBLIC_ID = 'homelab-pi5'

/** Flytten från application.yaml gav Pi 5:an det här namnet. På kartan har den alltid hetat "Pi 5". */
const IMPORTED_NAME = 'Homelab Pi5'

/** Maskinens korta namn på kartan, knapparna och i statistiken. Döps den om i admin gäller det nya namnet. */
export function mapName(id: string, displayName: string): string {
  return id === PUBLIC_ID && displayName === IMPORTED_NAME ? 'Pi 5' : displayName
}

/** En maskin i homelabben som ska synas på kartan. */
export interface MapMachine {
  /** Samma id som HomelabNode.id från API:t. */
  id: string
  label: string
  kind: MachineKind
  public: boolean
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
  node: HomelabNode
  status: Status
  /** Text under spriten, t.ex. 'ONLINE · 18% CPU', 'OFFLINE', 'INGEN KONTAKT', '...'. */
  statusText: string
  link: LinkState
}

export interface MapState {
  /** Maskinen som serverar sidan, null när den inte syns (dold, borttagen eller inte hämtad än). */
  publicName: string | null
  /** Antalet synliga maskiner, även de som inte ritas. null tills de är hämtade. */
  machineCount: number | null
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
  if (status === 'resting') return 'st rest'
  return 'st unknown'
}

/** Vad maskinen faktiskt svarar, utan simulerade avbrott. */
function realStatus(node: HomelabNode): Status {
  if (node.online) return 'online'
  return node.state === 'RESTING' ? 'resting' : 'offline'
}

/**
 * Räknar fram allt kartan ska visa.
 * - summary saknas (laddar eller fel): inga maskiner ritas, så att en dold eller borttagen aldrig visas.
 * - Cloudflare räknas alltid som uppe (sidan laddades ju).
 * - Routern är uppe om någon maskin svarar, eller om den publika inte är med i svaret (sidan kom ju hemifrån),
 *   så länge den inte är simulerat urdragen.
 */
export function deriveMap(summary: HomelabSummary | undefined, sim: Simulation): MapState {
  const routerSimOff = !!sim.router
  const nodes = summary?.nodes ?? []
  const publicNode = nodes.find((n) => n.id === PUBLIC_ID)

  const anyOnline = !publicNode || nodes.some((n) => n.online)
  const routerStatus: Status = routerSimOff ? 'offline' : anyOnline ? 'online' : 'unknown'

  const machines: MachineState[] = nodes.filter((n) => n.onMap).slice(0, MAX_ON_MAP).map((node) => {
    const machine: MapMachine = { id: node.id, label: mapName(node.id, node.displayName), kind: node.kind, public: node.id === PUBLIC_ID }
    let status = realStatus(node)
    let statusText: string
    if (routerSimOff) {
      status = 'offline'
      statusText = i18n.t('map.noContact')
    } else if (sim[machine.id]) {
      status = 'offline'
      statusText = 'OFFLINE'
    } else if (status === 'online') {
      statusText = node.cpuPercent != null ? `ONLINE · ${Math.round(node.cpuPercent)}% CPU` : 'ONLINE'
    } else {
      statusText = status === 'resting' ? i18n.t('homelab.resting') : 'OFFLINE'
    }
    const up = routerStatus === 'online' && status === 'online'
    const cable = link(up, node.cpuPercent, machine.public ? '' : 'lan')
    // Att en maskin vilar är inget avbrott, så kabeln ser inte trasig ut. Den har bara ingen trafik.
    return { machine, node, status, statusText, link: status === 'resting' ? { ...cable, cableClass: 'cable' } : cable }
  })

  // Syns inte den publika maskinen finns inget som säger att den är nere: sidan laddades ju.
  const publicUp = !publicNode || (publicNode.online && !sim[PUBLIC_ID])
  const siteUp = routerStatus === 'online' && publicUp
  const publicCpu = publicNode?.cpuPercent ?? null

  return {
    publicName: publicNode ? mapName(publicNode.id, publicNode.displayName) : null,
    machineCount: summary ? nodes.length : null,
    routerStatus,
    siteUp,
    internet: link(true, publicCpu, siteUp ? '' : 'warn'),
    tunnel: link(siteUp, publicCpu, ''),
    // Bara maskiner som är nere färgar kabeln. Att alla vilar är inget avbrott.
    trunkClass: routerStatus === 'online' && (machines.length === 0 || machines.some((m) => m.status !== 'offline')) ? 'cable' : 'cable down',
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
      rows: [{ key: i18n.t('map.tip.route'), value: `Cloudflare → ${map.publicName ?? i18n.t('map.tip.server')}` }, { key: i18n.t('map.tip.response'), value: map.siteUp ? i18n.t('map.tip.site') : 'Timeout' }],
    }
  }
  if (id === 'cloudflare') {
    return {
      name: 'Cloudflare', status: 'online', statusText: 'ONLINE',
      rows: [
        { key: i18n.t('map.tip.role'), value: i18n.t('map.tip.cloudflareRole', { name: map.publicName ?? i18n.t('map.tip.server') }) },
        { key: i18n.t('map.tip.openPorts'), value: '0' },
        { key: i18n.t('map.tip.response'), value: map.siteUp ? i18n.t('map.tip.site') : i18n.t('map.tip.errorPage') },
      ],
    }
  }
  if (id === 'router') {
    return {
      name: 'Router', status: map.routerStatus, statusText: map.routerStatus.toUpperCase(),
      rows: [{ key: i18n.t('map.tip.network'), value: i18n.t('map.tip.homeLan') }, { key: i18n.t('map.tip.machines'), value: map.machineCount === null ? '–' : String(map.machineCount) }],
    }
  }
  const m = map.machines.find((x) => x.machine.id === id)
  if (!m) return null
  const n = m.node
  const rows = [
    { key: i18n.t('map.tip.access'), value: m.machine.public ? i18n.t('map.tip.public') : i18n.t('map.tip.tailscale') },
    { key: 'CPU', value: n.cpuPercent != null ? `${Math.round(n.cpuPercent)}%` : '–' },
    { key: 'Temp', value: n.tempC != null ? `${Math.round(n.tempC)}°` : '–' },
    { key: i18n.t('homelab.containers'), value: n.containersRunning != null ? String(n.containersRunning) : '–' },
  ]
  return { name: m.machine.label, status: m.status, statusText: m.statusText, rows }
}

/** Status för ett maskinkort i Homelab-sektionen, med hänsyn till simulerade avbrott. */
export function cardStatus(node: HomelabNode, sim: Simulation): { status: Status; statusText: string } {
  if (sim.router) return { status: 'offline', statusText: i18n.t('map.noContact') }
  if (sim[node.id] || !node.online) return { status: 'offline', statusText: 'OFFLINE' }
  return { status: 'online', statusText: 'ONLINE' }
}

/** Knapparna under kartan: en per maskin på kartan plus routern. */
export function simulationTargets(map: MapState): { id: string; label: string }[] {
  return [...map.machines.map((m) => ({ id: m.machine.id, label: m.machine.label })), { id: 'router', label: 'Router' }]
}
