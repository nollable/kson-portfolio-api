import { useRef } from 'react'
import type { TouchEvent } from 'react'
import { trackClick } from '../../api/stats'
import { useElementWidth } from '../../hooks/useElementWidth'
import { useDeployTimeline } from '../../hooks/useDeployTimeline'
import { depClass, rocketClass } from './deploys'
import { visibleRange } from './window'
import Rocket from './Rocket'
import DeployLaunch from './DeployLaunch'
import { useTranslation } from 'react-i18next'

export default function DeployTimeline() {
  const { t: translate } = useTranslation()
  const t = useDeployTimeline()
  const cur = t.current
  /** Räknas en gång per flik och dag, hur många raketer man än tittar på. */
  const browse = (step: () => void) => () => { trackClick('fun:deploys'); step() }

  // Får inte alla plats visas bara ett fönster av raketer runt den valda, ingen sidscroll.
  const [scrollRef, width] = useElementWidth()
  const { from, to } = visibleRange(width, t.selected, t.deploys.length)
  const visible = t.deploys.map((d, i) => ({ d, i })).slice(from, to)

  // Svep åt vänster = nyare, åt höger = äldre.
  const touchX = useRef<number | null>(null)
  const onTouchStart = (e: TouchEvent) => { touchX.current = e.touches[0].clientX }
  const onTouchEnd = (e: TouchEvent) => {
    if (touchX.current === null) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (dx < -40 && !t.atLast) t.next()
    else if (dx > 40 && !t.atFirst) t.prev()
  }

  return (
    <div className="deploys">
      <div className="deploys-head">
        <h3>{translate('deploys.heading')}</h3>
        <span className="section-note">{t.note}</span>
      </div>
      {cur === null ? (
        <p className="muted">{t.emptyText}</p>
      ) : (
        <>
          <div className="deploys-track">
            <button
              type="button"
              className="arr"
              onClick={browse(t.prev)}
              disabled={t.atFirst}
              aria-label={translate('deploys.older')}
            >
              &lt;
            </button>
            <div className="deploys-scroll" ref={scrollRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
              <div className="deploys-line" />
              <div className="deploys-grid">
                {visible.map(({ d, i }) => (
                  <button
                    key={d.key}
                    type="button"
                    className={depClass(i === t.selected)}
                    onClick={browse(() => t.select(i))}
                    aria-label={d.aria}
                    aria-pressed={i === t.selected}
                  >
                    <Rocket
                      colors={d.colors}
                      className={rocketClass(d, t.launch?.index === i)}
                    />
                    {/* Hårt blanksteg efter siffran: "58 min" bryts aldrig, "just now" får bli två rader. */}
                    <span className="px dep-ago">{d.ago.replace(/^(\d+) /, '$1\u00a0')}</span>
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="arr"
              onClick={browse(t.next)}
              disabled={t.atLast}
              aria-label={translate('deploys.newer')}
            >
              &gt;
            </button>
          </div>
          <div className="deploys-detail">
            <div className="deploys-info">
              <div className="deploys-msg">{cur.message}</div>
              <div className="deploys-meta">
                <span className="px deploys-pos">{t.pos}</span> · <span className="mono">{cur.shortSha}</span> ·{' '}
                {translate('deploys.ago', { time: cur.ago })} · {translate('deploys.took', { duration: cur.duration })} · <span className={cur.statusClass}>{cur.statusText}</span>
              </div>
            </div>
          </div>
        </>
      )}
      <DeployLaunch launch={t.launch} />
    </div>
  )
}
