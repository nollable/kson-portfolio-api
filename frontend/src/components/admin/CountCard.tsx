import type { StatsCount } from '../../api/types'

/** Det mesta först, med en stapel per rad. */
export default function CountCard({
  title,
  counts,
  label,
  empty,
  limit = 8,
}: {
  title: string
  counts: StatsCount[]
  label: (l: string) => string
  empty: string
  limit?: number
}) {
  const shown = counts.slice(0, limit)
  const max = Math.max(1, ...shown.map(c => c.count))
  return (
    <section className="admin-card">
      <h2>{title}</h2>
      {shown.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="admin-list">
          {shown.map(c => (
            <li key={c.label} className="admin-row">
              <span className="label">{label(c.label)}</span>
              <span className="count">{c.count}</span>
              <span className="admin-meter" aria-hidden="true">
                <span style={{ width: `${(c.count / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
