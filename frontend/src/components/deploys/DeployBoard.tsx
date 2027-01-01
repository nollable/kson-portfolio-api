import { Suspense } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import type { DeployView } from '../../api/types'
import { trackClick } from '../../api/stats'
import { getDeploys } from '../../api/client'
import { useDeployTimeline } from '../../hooks/useDeployTimeline'
import DeployHead from './DeployHead'
import DeployDetail from './DeployDetail'
import { lazyView } from './lazyView'
import { tookText } from './viewData'
import type { DeployViewProps } from './viewData'

const VIEWS = {
  PIPELINE: lazyView<DeployViewProps>(() => import('./views/PipelineView')),
  LAUNCH: lazyView<DeployViewProps>(() => import('./views/LaunchView')),
  LOG: lazyView<DeployViewProps>(() => import('./views/LogView')),
  CONTAINERS: lazyView<DeployViewProps>(() => import('./views/ContainersView')),
}
const CalendarView = lazyView(() => import('./views/CalendarView'))

export type BoardView = Exclude<DeployView, 'ROCKETS'>

interface DeployBoardProps {
  view: BoardView
  action?: ReactNode
}

/** Alla vyer utom raketerna: samma kort, rubrik och rad, bara mitten skiljer. */
export default function DeployBoard({ view: current, action }: DeployBoardProps) {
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
