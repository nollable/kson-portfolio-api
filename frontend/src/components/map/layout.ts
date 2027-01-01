// Två layouter för nätverkskartan: liggande (desktop) och stående (mobil).
// Statuslogiken ligger i topology.ts, här finns bara var saker ritas. Med två maskiner ser kartan ut som den alltid har gjort,
// med tre eller fyra blir den högre så att namnen inte krockar.
import { createContext, useContext } from 'react'
import i18n from '../../i18n'
import type { MachineState } from './topology'

type Pt = { x: number; y: number }
type TipStyle = { left: string; top: string; transform: string }
type Text = Pt & { anchor: 'start' | 'middle' }

export interface MapLayout {
  vertical: boolean
  width: number
  height: number
  you: Pt
  cloudflare: Pt
  router: Pt
  /** Mitten av maskin nummer i sin sprite. */
  machine: (i: number) => Pt
  /** Avstånd från spritens mitt till namn- och statusraden. */
  labelDy: number
  statusDy: number
  paths: {
    internet: string
    tunnel: string
    trunk: string
    branch: (i: number) => string
    machine: (i: number) => string
  }
  texts: { internet: Text; tunnel: Text; lan: Text }
  /** Var ett DDoS-paket ligger, t = 0 vid Du och 1 vid routern. Procent av kartan. */
  packetAt: (t: number) => { left: string; top: string }
  /** Var röken från den överklockade maskinen stiger, procent av kartan. null när den inte ritas. */
  smokeAt: { left: number; top: number } | null
  hotspots: (machines: MachineState[]) => { id: string; label: string; left: string; top: string }[]
  tooltip: (id: string, machines: MachineState[]) => TipStyle
}

const pctOf = (width: number, height: number) => (p: Pt) => ({ left: `${(p.x / width) * 100}%`, top: `${(p.y / height) * 100}%` })

// ---------- Liggande ----------

const HW = 1100
const MACHINE_X = 900

/** Höjd, mittlinje och maskinernas rader efter antalet maskiner. */
const ROWS: readonly { height: number; mid: number; rows: number[] }[] = [
  { height: 360, mid: 180, rows: [] },
  { height: 360, mid: 180, rows: [180] },
  { height: 360, mid: 180, rows: [90, 270] },
  { height: 410, mid: 180, rows: [50, 180, 310] },
  { height: 540, mid: 245, rows: [50, 180, 310, 440] },
]

function horizontal(count: number, smoke: number): MapLayout {
  const { height, mid, rows } = ROWS[count]
  const pct = pctOf(HW, height)
  const you = { x: 110, y: mid }
  const cloudflare = { x: 370, y: mid }
  const router = { x: 620, y: mid }
  const machine = (i: number) => ({ x: MACHINE_X, y: rows[i] })
  const fixed: Record<string, Pt> = { you, cloudflare, router }
  return {
    vertical: false,
    width: HW,
    height,
    you,
    cloudflare,
    router,
    machine,
    labelDy: 52,
    statusDy: 70,
    paths: {
      internet: `M 150 ${mid} H 330`,
      tunnel: `M 410 ${mid} H 580`,
      trunk: `M 660 ${mid} H 760`,
      // Kablarna ritas som trunk + gren så att en nere maskin inte färgar den gemensamma biten.
      branch: (i) => `M 760 ${mid} V ${rows[i]} H 860`,
      machine: (i) => `M 660 ${mid} H 760 V ${rows[i]} H 860`,
    },
    texts: {
      internet: { x: 186, y: mid - 20, anchor: 'start' },
      tunnel: { x: 440, y: mid - 20, anchor: 'start' },
      // Mitt emellan kabelns hörn och den nedersta maskinens sprite, så att även den engelska texten får plats.
      lan: { x: 817, y: (rows.at(-1) ?? mid) - 12, anchor: 'middle' },
    },
    packetAt: (t) => ({ left: `${13 + t * 41}%`, top: `${(mid / height) * 100}%` }),
    smokeAt: smoke < 0 ? null : { left: 80, top: ((rows[smoke] - 32) / height) * 100 },
    hotspots: (machines) => [
      { id: 'you', label: i18n.t('map.you'), ...pct(you) },
      { id: 'cloudflare', label: 'Cloudflare', ...pct(cloudflare) },
      { id: 'router', label: 'Router', ...pct(router) },
      ...machines.map((m, i) => ({ id: m.machine.id, label: m.machine.label, ...pct(machine(i)) })),
    ],
    tooltip: (id, machines) => {
      if (id === 'you') {
        // Längst till vänster: rutan ligger åt höger så den inte hamnar utanför kartan.
        const p = pct(you)
        return { left: `calc(${p.left} - 40px)`, top: `calc(${p.top} - 52px)`, transform: 'translate(0, -100%)' }
      }
      const i = machines.findIndex((m) => m.machine.id === id)
      if (i >= 0) {
        const p = pct(machine(i))
        return { left: `calc(${p.left} - 56px)`, top: p.top, transform: 'translate(-100%, -50%)' }
      }
      const p = pct(fixed[id] ?? router)
      return { left: p.left, top: `calc(${p.top} - 52px)`, transform: 'translate(-50%, -100%)' }
    },
  }
}

// ---------- Stående ----------

// Du överst, sen Cloudflare, router och maskinerna längst ner, två i bredd.
const VW = 400
const CX = 200
/** Under routerns namn- och statusrad, så att kabeln inte går genom texten. */
const TRUNK_Y = 510
const FORK_Y = 550
const ROW_Y = 640
const SECOND_ROW_Y = 790

const SPOTS: readonly Pt[][] = [
  [],
  [{ x: 200, y: ROW_Y }],
  [{ x: 100, y: ROW_Y }, { x: 300, y: ROW_Y }],
  [{ x: 100, y: ROW_Y }, { x: 300, y: ROW_Y }, { x: 200, y: SECOND_ROW_Y }],
  [{ x: 100, y: ROW_Y }, { x: 300, y: ROW_Y }, { x: 100, y: SECOND_ROW_Y }, { x: 300, y: SECOND_ROW_Y }],
]

function vertical(count: number, smoke: number): MapLayout {
  const spots = SPOTS[count]
  const height = count > 2 ? 890 : 740
  const pct = pctOf(VW, height)
  const you = { x: CX, y: 70 }
  const cloudflare = { x: CX, y: 250 }
  const router = { x: CX, y: 430 }
  const fixed: Record<string, Pt> = { you, cloudflare, router }
  /** Från förgreningen till en maskin. Andra raden går först rakt ner mellan den första radens maskiner. */
  const down = (i: number) =>
    spots[i].y === ROW_Y ? `H ${spots[i].x} V ${ROW_Y - 40}` : `V ${SECOND_ROW_Y - 60} H ${spots[i].x} V ${SECOND_ROW_Y - 40}`
  return {
    vertical: true,
    width: VW,
    height,
    you,
    cloudflare,
    router,
    machine: (i) => spots[i],
    labelDy: 52,
    statusDy: 70,
    paths: {
      internet: `M ${CX} 150 V 210`,
      tunnel: `M ${CX} 330 V 390`,
      trunk: `M ${CX} ${TRUNK_Y} V ${FORK_Y}`,
      branch: (i) => `M ${CX} ${FORK_Y} ${down(i)}`,
      machine: (i) => `M ${CX} ${TRUNK_Y} V ${FORK_Y} ${down(i)}`,
    },
    texts: {
      internet: { x: CX + 14, y: 186, anchor: 'start' },
      tunnel: { x: CX + 14, y: 366, anchor: 'start' },
      lan: { x: CX + 14, y: FORK_Y - 14, anchor: 'start' },
    },
    // Paketen följer kabeln nedåt från Du (y 150) till routern (y 395).
    packetAt: (t) => ({ left: '50%', top: `${((150 + t * 245) / height) * 100}%` }),
    smokeAt: smoke < 0 ? null : { left: (spots[smoke].x / VW) * 100, top: ((spots[smoke].y - 48) / height) * 100 },
    hotspots: (machines) => [
      { id: 'you', label: i18n.t('map.you'), ...pct(you) },
      { id: 'cloudflare', label: 'Cloudflare', ...pct(cloudflare) },
      { id: 'router', label: 'Router', ...pct(router) },
      ...machines.map((m, i) => ({ id: m.machine.id, label: m.machine.label, ...pct(spots[i]) })),
    ],
    // Rutan centreras alltid i kartan (smal skärm). Under noden, utom för maskinerna längst ner.
    tooltip: (id, machines) => {
      const i = machines.findIndex((m) => m.machine.id === id)
      const top = pct(i >= 0 ? spots[i] : fixed[id] ?? router).top
      if (i >= 0) return { left: '50%', top: `calc(${top} - 48px)`, transform: 'translate(-50%, -100%)' }
      return { left: '50%', top: `calc(${top} + 48px)`, transform: 'translate(-50%, 0)' }
    },
  }
}

/** count är antalet maskiner på kartan (högst MAX_ON_MAP), smoke platsen för den överklockade eller -1. */
export function mapLayout(isVertical: boolean, count: number, smoke = -1): MapLayout {
  return (isVertical ? vertical : horizontal)(count, smoke)
}

/** Layouten som kartan ritas med just nu, så att effekterna ovanpå (spel, rök) hamnar rätt. */
export const MapLayoutContext = createContext<MapLayout>(mapLayout(false, 2))
export const useMapLayout = () => useContext(MapLayoutContext)
