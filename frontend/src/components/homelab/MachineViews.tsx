import { type ComponentType, lazy, Suspense, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { HomelabView, UptimeResponse } from '../../api/types'
import { useInView } from '../../hooks/useInView'
import type { Machine } from './machines'
import GaugesView from './views/GaugesView'
import './Homelab.css'

export interface MachineViewProps {
  machines: Machine[]
  /** Upptiden i dagar. Bara GAUGES visar den. */
  uptime?: UptimeResponse
}

/** Går koden inte att hämta, till exempel just efter en ny version, visas mätarna i stället för en tom sida. */
const load = (view: () => Promise<{ default: ComponentType<MachineViewProps> }>) =>
  lazy(() => view().catch(() => ({ default: GaugesView })))

/** En ny vy är en ny fil i views/ och en rad här. GAUGES är standard och ligger i huvudpaketet, de andra hämtas vid behov. */
const VIEWS: Record<HomelabView, ComponentType<MachineViewProps>> = {
  GAUGES: GaugesView,
  RACK: load(() => import('./views/RackView')),
  TERMINAL: load(() => import('./views/TerminalView')),
  CURVES: load(() => import('./views/CurvesView')),
  PIXEL: load(() => import('./views/PixelView')),
  TILES: load(() => import('./views/TilesView')),
  TACHO: load(() => import('./views/TachoView')),
  ORBIT: load(() => import('./views/OrbitView')),
}

/** Maskinerna i en viss vy. Rörelserna pausas när delen inte går att se. */
export default function MachineViews({ view, machines, uptime }: MachineViewProps & { view: HomelabView }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  const visible = useInView(ref)
  const View = VIEWS[view]
  return (
    <div ref={ref} className={visible ? 'hl' : 'hl still'} data-view={view}>
      {machines.length === 0 ? (
        <p className="muted">{t('homelab.none')}</p>
      ) : (
        <Suspense fallback={<p className="muted">{t('homelab.loading')}</p>}>
          <View machines={machines} uptime={uptime} />
        </Suspense>
      )}
    </div>
  )
}
