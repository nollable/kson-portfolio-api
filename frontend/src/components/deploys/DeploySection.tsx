import { Suspense, lazy } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import type { DeployView } from '../../api/types'
import { trackClick } from '../../api/stats'
import { getDeploys } from '../../api/client'
import { useDeployTimeline } from '../../hooks/useDeployTimeline'
import DeployTimeline from './DeployTimeline'
import DeployHead from './DeployHead'
import DeployDetail from './DeployDetail'
import { tookText } from './viewData'
import type { DeployViewProps } from './viewData'

/** Går delen inte att hämta, till exempel för att en ny version lagts ut, visas en rad i stället för en trasig sida. */
function LoadError() {
  const { t } = useTranslation()
  return <p className="muted">{t('deploys.viewFailed')}</p>
}

const view = <P extends object>(load: () => Promise<{ default: ComponentType<P> }>) =>
  lazy(() => load().catch(() => ({ default: LoadError as ComponentType<P> })))

const VIEWS = {
  PIPELINE: view<DeployViewProps>(() => import('./views/PipelineView')),
  LAUNCH: view<DeployViewProps>(() => import('./views/LaunchView')),
  LOG: view<DeployViewProps>(() => import('./views/LogView')),
  CONTAINERS: view<DeployViewProps>(() => import('./views/ContainersView')),
}
const CalendarView = view(() => import('./views/CalendarView'))

type BoardView = Exclude<DeployView, 'ROCKETS'>

interface DeployBoardProps {
  view: BoardView
  action?: ReactNode
}

/** Alla vyer utom raketerna: samma kort, rubrik och rad, bara mitten skiljer. */
function DeployBoard({ view: current, action }: DeployBoardProps) {
  const { t: translate } = useTranslation()
  const t = useDeployTimeline()
  // Samma fråga som i useDeployTimeline, så det blir inget extra anrop.
  const { data } = useQuery({ queryKey: ['deploys'], queryFn: getDeploys, retry: 1 })
  const note = `${translate('deploys.noteSource')}${data?.stale ? translate('deploys.noteStale') : ''}`

  let content
  if (current === 'CALENDAR') {
    content = <CalendarView />
  } else if (t.current === null) {
    content = <p className="muted">{t.emptyText}</p>
  } else {
    const View = VIEWS[current]
    const select = (index: number) => {
      trackClick('fun:deploys')
      t.select(index)
    }
    content = (
      <>
        <View deploys={t.deploys} selected={t.selected} onSelect={select} />
        <DeployDetail deploy={t.current} pos={t.pos} took={tookText(t.current)} />
      </>
    )
  }

  return (
    <div className="deploys dv">
      <DeployHead note={note} action={action} />
      <Suspense fallback={<p className="muted">{translate('deploys.viewLoading')}</p>}>{content}</Suspense>
    </div>
  )
}

interface DeploySectionProps {
  /** ROCKETS om den utelämnas. */
  view?: DeployView
  /** Ritas i deployrubriken. */
  action?: ReactNode
}

export default function DeploySection({ view: current = 'ROCKETS', action }: DeploySectionProps) {
  return current === 'ROCKETS' ? <DeployTimeline action={action} /> : <DeployBoard view={current} action={action} />
}
