import { useEffect, useRef } from 'react'
import { useDeployTimeline } from '../../hooks/useDeployTimeline'
import { depClass, rocketClass } from './deploys'
import Rocket from './Rocket'
import DeployLaunch from './DeployLaunch'

export default function DeployTimeline() {
  const t = useDeployTimeline()
  const cur = t.current

  // På smal skärm scrollar raketerna i sidled. Centrera den valda, annars syns bara de äldsta vid start.
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const box = scrollRef.current
    const sel = box?.querySelector<HTMLElement>('.dep.sel')
    if (!box || !sel || box.scrollWidth <= box.clientWidth) return
    const a = box.getBoundingClientRect()
    const b = sel.getBoundingClientRect()
    box.scrollLeft += b.left - a.left - (a.width - b.width) / 2
  }, [t.selected, t.deploys.length])

  return (
    <div className="deploys">
      <div className="deploys-head">
        <h3>Deployer</h3>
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
              onClick={t.prev}
              disabled={t.atFirst}
              aria-label="Äldre deploy"
            >
              &lt;
            </button>
            <div className="deploys-scroll" ref={scrollRef}>
              <div className="deploys-line" />
              <div className="deploys-grid">
                {t.deploys.map((d, i) => (
                  <button
                    key={d.key}
                    type="button"
                    className={depClass(i === t.selected)}
                    onClick={() => t.select(i)}
                    aria-label={d.aria}
                    aria-pressed={i === t.selected}
                  >
                    <Rocket
                      colors={d.colors}
                      className={rocketClass(d, t.launch?.index === i)}
                    />
                    <span className="px dep-ago">{d.ago}</span>
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="arr"
              onClick={t.next}
              disabled={t.atLast}
              aria-label="Nyare deploy"
            >
              &gt;
            </button>
          </div>
          <div className="deploys-detail">
            <div className="deploys-info">
              <div className="deploys-msg">{cur.message}</div>
              <div className="deploys-meta">
                <span className="px deploys-pos">{t.pos}</span> · <span className="mono">{cur.shortSha}</span> ·{' '}
                {cur.ago} sedan · bygget tog {cur.duration} · <span className={cur.statusClass}>{cur.statusText}</span>
              </div>
            </div>
          </div>
        </>
      )}
      <DeployLaunch launch={t.launch} />
    </div>
  )
}
