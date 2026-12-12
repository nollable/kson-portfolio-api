import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ApiError } from '../api/client'
import { getAdminStats } from '../api/stats'
import type { StatsCount, StatsDay } from '../api/types'
import AdminNav from '../components/admin/AdminNav'
import './AdminStatsPage.css'

const RANGES = [7, 30, 90] as const

/** Statistiken. I produktion ligger /admin och /api/admin bakom Cloudflare Access. */
export default function AdminStatsPage() {
  const [days, setDays] = useState<number>(30)
  const { data, error, isPending } = useQuery({
    queryKey: ['admin-stats', days],
    queryFn: () => getAdminStats(days),
    retry: false,
    staleTime: 30_000,
  })

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>Statistik</h1>
        </div>
        <div className="admin-range" role="group" aria-label="Period">
          {RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)}>
              {r} dagar
            </button>
          ))}
        </div>
      </div>

      {error && <StatsError error={error} />}
      {isPending && !error && <p className="muted">Hämtar statistik...</p>}

      {data && (
        <>
          <div className="admin-totals">
            <div className="admin-card">
              <h2>Besök</h2>
              <div className="admin-total">{data.totalVisits}</div>
            </div>
            <div className="admin-card">
              <h2>Klick</h2>
              <div className="admin-total">{data.totalClicks}</div>
            </div>
          </div>

          <div className="admin-card">
            <h2>Per dag</h2>
            <DayChart days={data.days} />
          </div>

          <div className="admin-grid">
            <CountList title="Varifrån" counts={data.referrers} empty="Inga besök än." />
            <CountList title="Mest klickat" counts={data.clicks} empty="Inga klick än." />
            <CountList title="Operativsystem" counts={data.os} empty="Inga besök än." />
            <CountList title="Webbläsare" counts={data.browsers} empty="Inga besök än." />
            <CountList title="Enhet" counts={data.devices} empty="Inga besök än." />
          </div>
        </>
      )}
    </div>
  )
}

function StatsError({ error }: { error: Error }) {
  if (error instanceof ApiError && error.status === 401) {
    return (
      <p className="error">
        Inte inloggad, eller så har inloggningen gått ut.{' '}
        <a href={window.location.pathname} onClick={() => window.location.reload()}>Ladda om sidan</a>{' '}
        för att logga in igen.
      </p>
    )
  }
  return <p className="error">Kunde inte hämta statistiken: {error.message}</p>
}

function DayChart({ days }: { days: StatsDay[] }) {
  const max = Math.max(1, ...days.map((d) => Math.max(d.visits, d.clicks)))
  const pct = (n: number) => `${(n / max) * 100}%`
  return (
    <>
      <div className="admin-legend">
        <span><i className="visits" />Besök</span>
        <span><i className="clicks" />Klick</span>
      </div>
      <div className="admin-chart">
        {days.map((d) => (
          <div key={d.day} className="admin-day" title={`${d.day}: ${d.visits} besök, ${d.clicks} klick`}>
            <span className="admin-bar visits" style={{ height: pct(d.visits) }} />
            <span className="admin-bar clicks" style={{ height: pct(d.clicks) }} />
          </div>
        ))}
      </div>
      {days.length > 0 && (
        <div className="admin-axis">
          <span>{days[0].day}</span>
          <span>{days[days.length - 1].day}</span>
        </div>
      )}
    </>
  )
}

function CountList({ title, counts, empty }: { title: string; counts: StatsCount[]; empty: string }) {
  const max = Math.max(1, ...counts.map((c) => c.count))
  return (
    <div className="admin-card">
      <h2>{title}</h2>
      {counts.length === 0 ? (
        <p className="muted">{empty}</p>
      ) : (
        <ul className="admin-list">
          {counts.map((c) => (
            <li key={c.label} className="admin-row">
              <span className="label">{c.label}</span>
              <span className="count">{c.count}</span>
              <span className="admin-meter" aria-hidden="true">
                <span style={{ width: `${(c.count / max) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
