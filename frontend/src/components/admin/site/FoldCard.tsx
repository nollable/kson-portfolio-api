import { type ComponentProps, type ReactNode, useId, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import CardIcon from './CardIcon'

/** Det som behöver synas även när kortet är ihopfällt. */
export interface CardStatus {
  changed: boolean
  /** Antal texter som saknar engelska. */
  gaps: number
  /** Varför servern inte tog emot något i kortet. */
  error: string | null
}

interface FoldCardProps {
  title: string
  icon: ComponentProps<typeof CardIcon>['name']
  /** Vad som är valt i kortet, på en rad. */
  summary?: string
  /** h2 för ett kort som inte ligger i en grupp. */
  heading?: 'h2' | 'h3'
  status?: CardStatus
  children: ReactNode
}

/** Ett kort som fälls ihop med rubriken. Innehållet göms bara, så det man har skrivit finns kvar. */
export default function FoldCard({ title, icon, summary, heading: Heading = 'h3', status, children }: FoldCardProps) {
  const { t } = useTranslation('admin')
  const id = useId()
  const [open, setOpen] = useState(false)
  /** Öppnat av ett fel i ett fält. Då glider kortet inte, för webbläsaren ska kunna rulla rätt på en gång. */
  const [atOnce, setAtOnce] = useState(false)
  const { changed = false, gaps = 0, error = null } = status ?? {}
  // I ett öppet kort syns varningarna vid fälten. Servern säger bara vilket fält det gäller, så felet visas alltid.
  const hasStatus = error !== null || (!open && (changed || gaps > 0))
  return (
    <section
      className={['site-card', open && 'is-open', atOnce && 'is-at-once'].filter(Boolean).join(' ')}
      aria-labelledby={`${id}-title`}
      // Webbläsaren kan inte visa vad som är fel i ett gömt fält, och då händer inget när man sparar.
      // Kortet måste vara öppet redan när händelsen är klar, för då flyttar webbläsaren fokus.
      onInvalidCapture={() => flushSync(() => {
        if (!open) setAtOnce(true)
        setOpen(true)
      })}
    >
      <div className="site-fold-head">
        <CardIcon name={icon} />
        <Heading id={`${id}-title`}>
          <button
            type="button"
            className="site-fold"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            aria-describedby={[summary && `${id}-summary`, hasStatus && `${id}-status`].filter(Boolean).join(' ') || undefined}
            onClick={() => {
              setAtOnce(false)
              setOpen(!open)
            }}
          >
            {title}
          </button>
        </Heading>
        {summary && <span className="site-fold-summary" id={`${id}-summary`}>{summary}</span>}
        {hasStatus && (
          <span className="site-fold-status" id={`${id}-status`}>
            {error !== null && <span className="error">{t('site.fold.error', { message: error })}</span>}
            {!open && changed && <span className="site-fold-changed">{t('site.fold.changed')}</span>}
            {!open && gaps > 0 && <span className="site-gap">{t('site.fold.gaps', { count: gaps })}</span>}
          </span>
        )}
      </div>
      {/* Tre lager: det yttre glider, det mellersta klipper och det inre har luften. Ihopfällt är det visibility: hidden.
          inert gäller redan medan kortet glider ihop, så att Tab inte hamnar i något som försvinner. */}
      <div className="site-fold-body" id={`${id}-body`} inert={!open}>
        <div>
          <div className="site-fold-content">{children}</div>
        </div>
      </div>
    </section>
  )
}
