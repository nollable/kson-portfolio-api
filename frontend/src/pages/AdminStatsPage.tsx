import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { listAdminProjects, sendWeeklyReport } from '../api/admin'
import { getAdminStats, getRecentVisits } from '../api/stats'
import type {
  AdminStats,
  RecentVisit,
  StatsCount,
  StatsDay,
  StatsHour,
} from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import TrackedLinks from '../components/admin/TrackedLinks'
import { useVisitors } from '../hooks/useVisitors'
import {
  SECTION_ORDER,
  type Delta,
  type TitleOf,
  cityLabel,
  clickName,
  clock,
  contactClicks,
  countryName,
  cvDownloads,
  groupClicks,
  pageName,
  percent,
  placeOf,
  pointDelta,
  ratio,
  relativeDelta,
  relativeTime,
  scrollDepth,
  sectionName,
  shortDay,
  sourceOf,
  topShares,
  yTicks,
} from '../components/admin/statsView'
import './AdminStatsPage.css'

const RANGES = [7, 30, 90] as const
/** Backendens stats.max-days. Längre perioder svarar den inte på. */
const MAX_DAYS = 90
const RECENT_LIMIT = 30

/** Statistiken. I produktion ligger /admin och /api/admin bakom Cloudflare Access. */
export default function AdminStatsPage() {
  const { t } = useTranslation('admin')
  const [days, setDays] = useState<number>(30)
  const now = useNow(30_000)

  const stats = useQuery({
    queryKey: ['admin-stats', days],
    queryFn: () => getAdminStats(days),
    retry: false,
    staleTime: 30_000,
  })
  // Förra perioden har bara totaler i svaret. Klick per knapp fås som dubbla perioden minus den här.
  const canCompare = days * 2 <= MAX_DAYS
  const double = useQuery({
    queryKey: ['admin-stats', days * 2],
    queryFn: () => getAdminStats(days * 2),
    retry: false,
    staleTime: 30_000,
    enabled: canCompare,
  })
  const recent = useQuery({
    queryKey: ['admin-stats-recent', RECENT_LIMIT],
    queryFn: () => getRecentVisits(RECENT_LIMIT),
    retry: false,
    refetchInterval: 60_000,
  })
  const projects = useQuery({
    queryKey: ['admin-projects'],
    queryFn: listAdminProjects,
    retry: false,
  })

  const titleOf = useMemo<TitleOf>(() => {
    const titles = new Map((projects.data ?? []).map(p => [p.slug, p.title]))
    return slug => titles.get(slug) ?? slug
  }, [projects.data])

  const data = stats.data
  const previousClicks =
    canCompare && double.data && data
      ? subtract(double.data.clicks, data.clicks)
      : null

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('stats.title')}</h1>
        </div>
        <div className="admin-range" role="group" aria-label={t('stats.period')}>
          {RANGES.map(r => (
            <button
              key={r}
              type="button"
              aria-pressed={days === r}
              onClick={() => setDays(r)}
            >
              {t('stats.days', { count: r })}
            </button>
          ))}
        </div>
      </div>

      {stats.error && (
        <AdminError error={stats.error} what={t('errors.what.stats')} />
      )}
      {stats.isPending && !stats.error && (
        <p className="muted">{t('stats.loading')}</p>
      )}

      {data && (
        <>
          <WeeklyReportButton />
          <Kpis data={data} days={days} previousClicks={previousClicks} />
          <LastVisit visits={recent.data} now={now} />

          <section className="admin-card">
            <h2>{t('stats.perDay')}</h2>
            <VisitorChart days={data.days} />
          </section>

          <TrackedLinks titleOf={titleOf} now={now} />

          <div className="st-feed-grid">
            <RecentFeed
              visits={recent.data}
              error={recent.error}
              titleOf={titleOf}
              now={now}
            />
            <div className="st-side">
              <ScrollDepth
                sections={data.details.sections}
                pages={data.details.pages}
              />
              <CountCard
                title={t('stats.pageViews')}
                counts={data.details.pages}
                label={l => pageName(l, titleOf)}
                empty={t('stats.noPageViews')}
              />
              <Places
                countries={data.details.countries}
                cities={data.details.cities}
                referrers={data.referrers}
              />
            </div>
          </div>

          <Heatmap hours={data.details.hours} />

          <div className="st-two">
            <Clicks clicks={data.clicks} titleOf={titleOf} />
            <Tech
              os={data.os}
              browsers={data.browsers}
              devices={data.devices}
            />
          </div>
        </>
      )}
    </div>
  )
}

/** Tiden just nu, uppdaterad med jämna mellanrum så att "för X min sedan" håller sig aktuell. */
function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return now
}

/** Klick per knapp i a minus b. Används för att få fram förra perioden ur dubbla perioden. */
function subtract(a: StatsCount[], b: StatsCount[]): StatsCount[] {
  const minus = new Map(b.map(c => [c.label, c.count]))
  return a.map(c => ({
    label: c.label,
    count: Math.max(0, c.count - (minus.get(c.label) ?? 0)),
  }))
}

// ---------- Nyckeltal ----------

function Kpis({
  data,
  days,
  previousClicks,
}: {
  data: AdminStats
  days: number
  previousClicks: StatsCount[] | null
}) {
  const { t } = useTranslation('admin')
  const { current, previous } = data.details
  const rate = ratio(current.clickers, current.visits)
  const prevRate = ratio(previous.clickers, previous.visits)
  const contact = contactClicks(data.clicks)
  const cv = cvDownloads(data.clicks)
  const vs = t('stats.vs', { days })
  // Samma siffra som i footern. Delar cache med den (queryKey ['visitors']), så inget extra anrop.
  const total = useVisitors().data?.count
  // Dagarna kommer utan luckor och slutar idag.
  const today = data.days.at(-1)
  const yesterday = data.days.at(-2)
  const best = data.details.bestDay

  const period = t('stats.periodLast', { days })
  const noCompare = previousClicks ? vs : t('stats.noCompare90')

  return (
    <div className="st-kpi-groups">
      <KpiGroup title={t('stats.groupVisits')}>
        <Kpi
          title={t('stats.total')}
          value={total === undefined ? '–' : total.toLocaleString(i18n.t('locale'))}
          hint={t('stats.totalHint')}
          delta={{
            text: `+${current.visits}`,
            trend: current.visits > 0 ? 'up' : 'flat',
          }}
          vs={period}
        />
        <Kpi
          title={t('stats.today')}
          value={String(today?.visits ?? 0)}
          hint={t('stats.todayHint')}
          delta={{ text: t('stats.yesterday', { count: yesterday?.visits ?? 0 }), trend: 'none' }}
          vs={best ? t('stats.record', { count: best.visits, day: shortDay(best.day) }) : ''}
        />
        <Kpi
          title={t('stats.visitors')}
          value={String(current.visits)}
          hint={t('stats.visitorsHint', { period })}
          delta={relativeDelta(current.visits, previous.visits)}
          vs={vs}
        />
        <Kpi
          title={t('stats.clicked')}
          value={percent(rate)}
          sub={t('stats.ofTotal', { part: current.clickers, whole: current.visits })}
          hint={t('stats.clickedHint')}
          delta={pointDelta(rate, prevRate)}
          vs={vs}
        />
      </KpiGroup>
      <KpiGroup title={t('stats.groupContact')}>
        <Kpi
          title={t('stats.messages')}
          value={String(current.messages)}
          hint={t('stats.messagesHint')}
          delta={relativeDelta(current.messages, previous.messages)}
          vs={vs}
        />
        <Kpi
          title={t('stats.contactClicks')}
          value={String(contact)}
          hint={t('stats.contactClicksHint')}
          delta={relativeDelta(
            contact,
            previousClicks ? contactClicks(previousClicks) : null
          )}
          vs={noCompare}
        />
        <Kpi
          title={t('stats.cv')}
          value={String(cv)}
          hint={t('stats.cvHint')}
          delta={relativeDelta(
            cv,
            previousClicks ? cvDownloads(previousClicks) : null
          )}
          vs={noCompare}
        />
      </KpiGroup>
    </div>
  )
}

function KpiGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="st-kpi-group">
      <h2 className="st-kpi-group-head">{title}</h2>
      <div className="st-kpis">{children}</div>
    </section>
  )
}

function Kpi({
  title,
  value,
  sub,
  hint,
  delta,
  vs,
}: {
  title: string
  value: string
  sub?: string
  hint: string
  delta: Delta
  vs: string
}) {
  return (
    <div className="admin-card st-kpi" title={hint}>
      <h3 className="st-kpi-title">{title}</h3>
      <div className="admin-total">
        {value}
        {sub && <span className="st-kpi-sub">{sub}</span>}
      </div>
      <p className="st-kpi-hint">{hint}</p>
      <div className="st-delta">
        <span className={`st-trend ${delta.trend}`}>{delta.text}</span>
        <span>{delta.note ?? vs}</span>
      </div>
    </div>
  )
}

// ---------- Veckorapport ----------

/** Skickar måndagsrapporten direkt, för att testa mejlet eller få veckan på en gång. */
function WeeklyReportButton() {
  const { t } = useTranslation('admin')
  const send = useMutation({ mutationFn: sendWeeklyReport })
  const r = send.data
  return (
    <p className="st-report">
      <button
        type="button"
        className="inbox-btn"
        disabled={send.isPending}
        onClick={() => send.mutate()}
      >
        {send.isPending ? t('stats.sending') : t('stats.sendReport')}
      </button>
      <span className="muted">
        {send.error
          ? t('stats.sendFailed', { message: send.error.message })
          : r
            ? r.sent
              ? t('stats.sent', { from: shortDay(r.from), to: shortDay(r.to) })
              : t('stats.noMail')
            : t('stats.schedule')}
      </span>
    </p>
  )
}

// ---------- Senaste besök ----------

function latest(visits: RecentVisit[]): RecentVisit | undefined {
  return visits.reduce<RecentVisit | undefined>(
    (best, v) =>
      !best || Date.parse(v.lastSeen) > Date.parse(best.lastSeen) ? v : best,
    undefined
  )
}

function LastVisit({
  visits,
  now,
}: {
  visits: RecentVisit[] | undefined
  now: number
}) {
  const { t } = useTranslation('admin')
  if (!visits) return null
  const v = latest(visits)
  if (!v) return <p className="st-last muted">{t('stats.noVisits')}</p>
  return (
    <p className="st-last">
      <span className="st-pulse" aria-hidden="true" />
      {t('stats.lastVisit')}{' '}
      <strong title={clock(v.lastSeen)}>{relativeTime(v.lastSeen, now)}</strong>
      <span className="st-dot">·</span>
      {placeOf(v)}
      <span className="st-dot">·</span>{t('stats.via', { source: sourceOf(v) })}
    </p>
  )
}

// ---------- Diagram ----------

function VisitorChart({ days }: { days: StatsDay[] }) {
  const { t } = useTranslation('admin')
  const max = Math.max(0, ...days.map(d => d.visits))
  const ticks = yTicks(max)
  const top = ticks[ticks.length - 1]
  const pct = (n: number) => `${(n / top) * 100}%`
  // Datum var 7:e dag räknat bakifrån, så att i dag alltid har ett. 7 dagar får alla.
  const step = days.length <= 7 ? 1 : 7
  const labelled = (i: number) => (days.length - 1 - i) % step === 0

  return (
    <div className="st-chart">
      <div className="st-yaxis" aria-hidden="true">
        {ticks.map(t => (
          <span key={t} style={{ bottom: pct(t) }}>
            {t}
          </span>
        ))}
      </div>
      <div className="st-plot">
        {ticks.map(t => (
          <span
            key={t}
            className="st-grid"
            style={{ bottom: pct(t) }}
            aria-hidden="true"
          />
        ))}
        <div className="st-bars">
          {days.map((d, i) => (
            <div
              key={d.day}
              className="st-col"
              title={t('stats.barTitle', { day: shortDay(d.day), count: d.visits })}
            >
              <span className="st-bar" style={{ height: pct(d.visits) }} />
              {labelled(i) && (
                <span className="st-xlabel">{shortDay(d.day)}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---------- Senaste besöken ----------

function RecentFeed({
  visits,
  error,
  titleOf,
  now,
}: {
  visits: RecentVisit[] | undefined
  error: Error | null
  titleOf: TitleOf
  now: number
}) {
  const { t } = useTranslation('admin')
  return (
    <section className="admin-card">
      <h2>{t('stats.recent')}</h2>
      {error && <AdminError error={error} what={t('errors.what.recent')} />}
      {!visits && !error && <p className="muted">{t('stats.fetching')}</p>}
      {visits && visits.length === 0 && <p className="muted">{t('stats.noVisits')}</p>}
      {visits && visits.length > 0 && (
        <ol className="st-feed">
          {visits.map(v => (
            <li
              key={`${v.firstSeen}|${v.lastSeen}|${v.city}|${v.os}|${v.browser}`}
              className="st-visit"
            >
              <div className="st-visit-head">
                <strong>{placeOf(v)}</strong>
                <span className="muted" title={clock(v.firstSeen)}>
                  {relativeTime(v.firstSeen, now)}
                </span>
              </div>
              <div className="st-visit-meta muted">
                {t('stats.via', { source: sourceOf(v) })}
                {(v.os || v.browser || v.device) && (
                  <>
                    {' '}
                    · {[v.os, v.browser, v.device].filter(Boolean).join(' / ')}
                  </>
                )}
              </div>
              {v.pages.length > 0 && (
                <ul className="st-chips">
                  {v.pages.map(p => (
                    <li key={p}>{pageName(p, titleOf)}</li>
                  ))}
                </ul>
              )}
              <DepthMeter sections={v.sections} />
              {v.clicks.length > 0 && (
                <ul className="st-chips clicks">
                  {v.clicks.map(c => (
                    <li key={c}>{clickName(c, titleOf)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}

/** Fem segment, ett per del av startsidan, fyllda fram till den djupaste besökaren nådde. */
function DepthMeter({ sections }: { sections: string[] }) {
  const { t } = useTranslation('admin')
  const depth = scrollDepth(sections)
  const reached =
    depth === 0
      ? t('stats.noScroll')
      : t('stats.reached', { section: sectionName(SECTION_ORDER[depth - 1]) })
  return (
    <div className="st-depth" title={reached}>
      <span className="st-depth-bar" aria-hidden="true">
        {SECTION_ORDER.map((id, i) => (
          <i key={id} className={i < depth ? 'on' : undefined} />
        ))}
      </span>
      <span className="muted">{reached}</span>
    </div>
  )
}

// ---------- Scroll, sidor, platser ----------

/** Andel av startsidans besökare som scrollade fram till varje del. */
function ScrollDepth({
  sections,
  pages,
}: {
  sections: StatsCount[]
  pages: StatsCount[]
}) {
  const { t } = useTranslation('admin')
  const home = pages.find(p => p.label === 'page:home')?.count ?? 0
  const byId = new Map(
    sections.map(s => [s.label.replace(/^section:/, ''), s.count])
  )
  const base = Math.max(home, ...byId.values(), 0)
  return (
    <section className="admin-card">
      <h2>{t('stats.scrollDepth')}</h2>
      {base === 0 ? (
        <p className="muted">{t('stats.noData')}</p>
      ) : (
        <ul className="admin-list">
          {SECTION_ORDER.map(id => {
            const n = byId.get(id) ?? 0
            return (
              <li key={id} className="admin-row">
                <span className="label">{sectionName(id)}</span>
                <span className="count">{percent(n / base)}</span>
                <span className="admin-meter" aria-hidden="true">
                  <span style={{ width: `${(n / base) * 100}%` }} />
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function CountCard({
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

function Places({
  countries,
  cities,
  referrers,
}: {
  countries: StatsCount[]
  cities: StatsCount[]
  referrers: StatsCount[]
}) {
  const { t } = useTranslation('admin')
  const [tab, setTab] = useState<'city' | 'country' | 'source'>('city')
  const lists = {
    city: { counts: cities, label: cityLabel },
    country: { counts: countries, label: countryName },
    source: { counts: referrers, label: (l: string) => (l === 'direkt' ? t('names.direct') : l) },
  }
  const { counts, label } = lists[tab]
  const shown = counts.slice(0, 8)
  const max = Math.max(1, ...shown.map(c => c.count))
  return (
    <section className="admin-card">
      <div className="st-card-head">
        <h2>{t('stats.from')}</h2>
        <div className="st-tabs" role="group" aria-label={t('stats.show')}>
          <button
            type="button"
            aria-pressed={tab === 'city'}
            onClick={() => setTab('city')}
          >
            {t('stats.city')}
          </button>
          <button
            type="button"
            aria-pressed={tab === 'country'}
            onClick={() => setTab('country')}
          >
            {t('stats.country')}
          </button>
          <button
            type="button"
            aria-pressed={tab === 'source'}
            onClick={() => setTab('source')}
          >
            {t('stats.source')}
          </button>
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="muted">{t('stats.noData')}</p>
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

// ---------- Heatmap ----------

const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const
const HOURS = Array.from({ length: 24 }, (_, h) => h)

function Heatmap({ hours }: { hours: StatsHour[] }) {
  const { t } = useTranslation('admin')
  const counts = new Map(hours.map(h => [`${h.weekday}-${h.hour}`, h.count]))
  const max = Math.max(1, ...hours.map(h => h.count))
  return (
    <section className="admin-card">
      <h2>{t('stats.when')}</h2>
      <div className="st-heat-wrap">
        <div className="st-heat">
          <span />
          {HOURS.map(h => (
            <span key={h} className="st-heat-hour">
              {h % 3 === 0 ? String(h).padStart(2, '0') : ''}
            </span>
          ))}
          {WEEKDAYS.map((day, d) => (
            <HeatRow
              key={day}
              name={t(`weekdays.${day}`)}
              weekday={d + 1}
              counts={counts}
              max={max}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

function HeatRow({
  name,
  weekday,
  counts,
  max,
}: {
  name: string
  weekday: number
  counts: Map<string, number>
  max: number
}) {
  const { t } = useTranslation('admin')
  return (
    <>
      <span className="st-heat-day">{name}</span>
      {HOURS.map(h => {
        const n = counts.get(`${weekday}-${h}`) ?? 0
        const strength = n === 0 ? 0 : 20 + Math.round((n / max) * 80)
        return (
          <span
            key={h}
            className="st-heat-cell"
            style={{ '--heat': `${strength}%` } as CSSProperties}
            title={t('stats.heatTitle', { day: name, from: String(h).padStart(2, '0'), to: String((h + 1) % 24).padStart(2, '0'), count: n })}
          />
        )
      })}
    </>
  )
}

// ---------- Klick ----------

function Clicks({
  clicks,
  titleOf,
}: {
  clicks: StatsCount[]
  titleOf: TitleOf
}) {
  const { t } = useTranslation('admin')
  const groups = groupClicks(clicks, titleOf)
  const max = Math.max(1, ...groups.flatMap(g => g.items.map(i => i.count)))
  return (
    <section className="admin-card">
      <h2>{t('stats.clicks')}</h2>
      {groups.length === 0 ? (
        <p className="muted">{t('stats.noClicks')}</p>
      ) : (
        <div className="st-groups">
          {groups.map(g => (
            <div key={g.name}>
              <h3 className="st-group-head">
                {g.name}
                <span>{t('stats.clicksTotal', { count: g.total })}</span>
              </h3>
              <ul className="admin-list">
                {g.items.map(i => (
                  <li key={i.key} className="admin-row">
                    <span className="label">
                      {i.label}
                      {i.detail && (
                        <span className="muted st-detail"> {i.detail}</span>
                      )}
                    </span>
                    <span className="count">{i.count}</span>
                    <span className="admin-meter" aria-hidden="true">
                      <span style={{ width: `${(i.count / max) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

// ---------- OS, webbläsare, enhet ----------

function Tech({
  os,
  browsers,
  devices,
}: {
  os: StatsCount[]
  browsers: StatsCount[]
  devices: StatsCount[]
}) {
  const { t } = useTranslation('admin')
  const columns = [
    { title: 'OS', rows: topShares(os, 4) },
    { title: t('stats.browser'), rows: topShares(browsers, 4) },
    { title: t('stats.device'), rows: topShares(devices, 3) },
  ]
  return (
    <section className="admin-card">
      <h2>{t('stats.tech')}</h2>
      <div className="st-tech">
        {columns.map(col => (
          <div key={col.title}>
            <h3 className="st-group-head">{col.title}</h3>
            {col.rows.length === 0 ? (
              <p className="muted">–</p>
            ) : (
              <ul className="st-tech-list">
                {col.rows.map(r => (
                  <li key={r.label}>
                    <span className="label">{r.label}</span>
                    <span className="count">{percent(r.share)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
