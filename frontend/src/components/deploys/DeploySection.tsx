import { Suspense, useCallback, useRef } from 'react'
import type { ReactNode } from 'react'
import type { DeployView } from '../../api/types'
import DeployTimeline from './DeployTimeline'
import { lazyView } from './lazyView'

// Resten av vyerna hämtas först när någon annan än raketerna är vald.
const DeployBoard = lazyView(() => import('./DeployBoard'))

interface DeploySectionProps {
  /** ROCKETS om den utelämnas. */
  view?: DeployView
  /** Ritas i deployrubriken. */
  action?: ReactNode
}

export default function DeploySection({ view = 'ROCKETS', action }: DeploySectionProps) {
  // Ett byte av vy ritar ett nytt kort med en ny knapp. Fokus följer med, annars tappar tangentbordet sin plats.
  const focused = useRef(false)
  const restore = useCallback((node: HTMLSpanElement | null) => {
    if (focused.current) node?.querySelector('button')?.focus()
  }, [])
  const kept = action ? (
    <span
      ref={restore}
      onFocus={() => { focused.current = true }}
      // Försvinner knappen ur sidan finns inget nytt mål, då gäller fokus fortfarande.
      onBlur={(e) => { if (e.relatedTarget) focused.current = false }}
    >
      {action}
    </span>
  ) : undefined
  if (view === 'ROCKETS') return <DeployTimeline action={kept} />
  // Kortet finns kvar medan koden hämtas, så att byteknappen inte försvinner under fingret.
  return (
    <Suspense fallback={<div className="deploys">{kept}</div>}>
      <DeployBoard view={view} action={kept} />
    </Suspense>
  )
}
