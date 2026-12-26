import { type ReactNode, useId, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'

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
  startsOpen?: boolean
  status?: CardStatus
  children: ReactNode
}

/** Ett kort som fälls ihop med rubriken. Innehållet göms bara, så det man har skrivit finns kvar. */
export default function FoldCard({ title, startsOpen = false, status, children }: FoldCardProps) {
  const { t } = useTranslation('admin')
  const id = useId()
  const [open, setOpen] = useState(startsOpen)
  const { changed = false, gaps = 0, error = null } = status ?? {}
  // I ett öppet kort syns varningarna vid fälten. Servern säger bara vilket fält det gäller, så felet visas alltid.
  const hasStatus = error !== null || (!open && (changed || gaps > 0))
  return (
    <section
      className="admin-card site-card"
      aria-labelledby={`${id}-title`}
      // Webbläsaren kan inte visa vad som är fel i ett gömt fält, och då händer inget när man sparar.
      // Kortet måste vara öppet redan när händelsen är klar, för då flyttar webbläsaren fokus.
      onInvalidCapture={() => flushSync(() => setOpen(true))}
    >
      <div className="site-fold-head">
        <h2 id={`${id}-title`}>
          <button
            type="button"
            className="site-fold"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            aria-describedby={hasStatus ? `${id}-status` : undefined}
            onClick={() => setOpen(!open)}
          >
            {title}
          </button>
        </h2>
        {hasStatus && (
          <span className="site-fold-status" id={`${id}-status`}>
            {error !== null && <span className="error">{t('site.fold.error', { message: error })}</span>}
            {!open && changed && <span>{t('site.fold.changed')}</span>}
            {!open && gaps > 0 && <span className="site-gap">{t('site.fold.gaps', { count: gaps })}</span>}
          </span>
        )}
      </div>
      <div className="site-fold-body" id={`${id}-body`} hidden={!open}>{children}</div>
    </section>
  )
}
