// Två layouter för nätverkskartan: liggande (topology.ts, desktop) och stående (mobil).
// Statuslogiken ligger kvar i topology.ts, här finns bara var saker ritas.
import { createContext, useContext } from 'react'
import { MAP_WIDTH, MAP_HEIGHT, MAP_MACHINES, POS, PATHS, hotspots as hotspotsH, tooltipPosition as tooltipH } from './topology'
import i18n from '../../i18n'

type Pt = { x: number; y: number }
type TipStyle = { left: string; top: string; transform: string }

export interface MapLayout {
  vertical: boolean
  width: number
  height: number
  you: Pt
  cloudflare: Pt
  router: Pt
  /** Mitten av en maskins sprite, utifrån maskinens rad (y) i den liggande layouten. */
  machine: (rowY: number) => Pt
  /** Avstånd från spritens mitt till namn- och statusraden. */
  labelDy: number
  statusDy: number
  paths: {
    internet: string
    tunnel: string
    trunk: string
    branch: (rowY: number) => string
    machine: (rowY: number) => string
  }
  texts: { internet: Pt & { anchor: 'start' | 'middle' }; tunnel: Pt & { anchor: 'start' | 'middle' }; lan: Pt & { anchor: 'start' | 'middle' } }
  /** Var ett DDoS-paket ligger, t = 0 vid Du och 1 vid routern. Procent av kartan. */
  packetAt: (t: number) => { left: string; top: string }
  /** Var röken från Pi 5 stiger, procent av kartan. */
  smokeAt: { left: number; top: number }
  hotspots: () => { id: string; label: string; left: string; top: string }[]
  tooltip: (id: string) => TipStyle
}

export const horizontal: MapLayout = {
  vertical: false,
  width: MAP_WIDTH,
  height: MAP_HEIGHT,
  you: POS.you,
  cloudflare: POS.cloudflare,
  router: POS.router,
  machine: (y) => ({ x: POS.machineX, y }),
  labelDy: 52,
  statusDy: 70,
  paths: PATHS,
  texts: {
    internet: { x: 186, y: 160, anchor: 'start' },
    tunnel: { x: 440, y: 160, anchor: 'start' },
    // Mitt emellan kabelns hörn och maskinens sprite, så att även den engelska texten får plats.
    lan: { x: 817, y: 258, anchor: 'middle' },
  },
  packetAt: (t) => ({ left: `${13 + t * 41}%`, top: '50%' }),
  smokeAt: { left: 80, top: 16 },
  hotspots: hotspotsH,
  tooltip: tooltipH,
}

// Stående: Du överst, sen Cloudflare, router och maskinerna bredvid varandra längst ner.
const VW = 400
const VH = 740
const CX = 200
/** Under routerns namn- och statusrad, så att kabeln inte går genom texten. */
const TRUNK_Y = 510
const FORK_Y = 550
const MACHINE_Y = 640
/** Liggande rad 90 → vänster, 270 → höger, 180 → mitten. */
const colX = (rowY: number) => Math.round(100 + ((rowY - 90) / 180) * 200)
const pct = (p: Pt) => ({ left: `${(p.x / VW) * 100}%`, top: `${(p.y / VH) * 100}%` })

const vYou = { x: CX, y: 70 }
const vCf = { x: CX, y: 250 }
const vRouter = { x: CX, y: 430 }
const vMachine = (rowY: number) => ({ x: colX(rowY), y: MACHINE_Y })

export const vertical: MapLayout = {
  vertical: true,
  width: VW,
  height: VH,
  you: vYou,
  cloudflare: vCf,
  router: vRouter,
  machine: vMachine,
  labelDy: 52,
  statusDy: 70,
  paths: {
    internet: `M ${CX} 150 V 210`,
    tunnel: `M ${CX} 330 V 390`,
    trunk: `M ${CX} ${TRUNK_Y} V ${FORK_Y}`,
    branch: (y) => `M ${CX} ${FORK_Y} H ${colX(y)} V 600`,
    machine: (y) => `M ${CX} ${TRUNK_Y} V ${FORK_Y} H ${colX(y)} V 600`,
  },
  texts: {
    internet: { x: CX + 14, y: 186, anchor: 'start' },
    tunnel: { x: CX + 14, y: 366, anchor: 'start' },
    lan: { x: CX + 14, y: FORK_Y - 14, anchor: 'start' },
  },
  // Paketen följer kabeln nedåt från Du (y 150) till routern (y 395).
  packetAt: (t) => ({ left: '50%', top: `${((150 + t * 245) / VH) * 100}%` }),
  smokeAt: { left: 25, top: 80 },
  hotspots: () => [
    { id: 'you', label: i18n.t('map.you'), ...pct(vYou) },
    { id: 'cloudflare', label: 'Cloudflare', ...pct(vCf) },
    { id: 'router', label: 'Router', ...pct(vRouter) },
    ...MAP_MACHINES.map((m) => ({ id: m.id, label: m.label, ...pct(vMachine(m.y)) })),
  ],
  // Rutan centreras alltid i kartan (smal skärm). Under noden, utom för maskinerna längst ner.
  tooltip: (id) => {
    const m = MAP_MACHINES.find((x) => x.id === id)
    const p = m ? vMachine(m.y) : id === 'you' ? vYou : id === 'cloudflare' ? vCf : vRouter
    const top = pct(p).top
    if (m) return { left: '50%', top: `calc(${top} - 48px)`, transform: 'translate(-50%, -100%)' }
    return { left: '50%', top: `calc(${top} + 48px)`, transform: 'translate(-50%, 0)' }
  },
}

/** Layouten som kartan ritas med just nu, så att effekterna ovanpå (spel, rök) hamnar rätt. */
export const MapLayoutContext = createContext<MapLayout>(horizontal)
export const useMapLayout = () => useContext(MapLayoutContext)
