import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import '../i18n/admin'
import { listAdminProjects, listContactMessages } from '../api/admin'
import { getDeploys } from '../api/client'
import { getAdminStats } from '../api/stats'
import type { TrackedLink } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { projectGaps, unopenedLinks } from '../components/admin/attention'
import OwnVisits from '../components/admin/OwnVisits'
import Kpi from '../components/admin/Kpi'
import { clock, relativeDelta, relativeTime, shortDay } from '../components/admin/statsView'
import { useNow } from '../components/admin/useNow'
import { isClosed, linkOf, todayIso } from '../components/jobs/jobsView'
import { useJobs, useTrackedLinks } from '../components/jobs/useJobs'
import { toTimeline } from '../components/deploys/deploys'
import { uptimeView } from '../components/homelab/uptimeView'
import { useHomelab } from '../hooks/useHomelab'
import { uptimeFor, useUptime } from '../hooks/useUptime'
import './AdminHomePage.css'

const ROWS = 4
const WEEK = 7

/** Adminstartsidan: det som är nytt sedan sist, med länkar vidare till varje del. */
export default function AdminHomePage() {
  const { t } = useTranslation('admin')
  const now = useNow(30_000)

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('home.title')}</h1>
        </div>
        <Link className="btn primary" to="/admin/projects/new">{t('projects.new')}</Link>
      </div>

      <Numbers />
      <OwnVisits />
      <Interviews />
      <Attention now={now} />
      <div className="ah-grid">
        <Messages now={now} />
        <Applications now={now} />
        <Machines />
        <Deploys now={now} />
      </div>
    </div>
  )
}

function Numbers() {
  const { t } = useTranslation('admin')
  // Samma nycklar som statistiksidan, så att den öppnas direkt ur cachen.
  const { data, error } = useQuery({
    queryKey: ['admin-stats', WEEK],
    queryFn: () => getAdminStats(WEEK),
    retry: false,
    staleTime: 30_000,
    refetchInterval: 60_000,
  })
  if (!data) return error ? <AdminError error={error} what={t('errors.what.stats')} /> : <p className="muted">{t('stats.loading')}</p>

  const { current, previous, bestDay } = data.details
  return (
    <div className="kpi-row is-big">
      <Kpi
        big
        title={t('stats.today')}
        value={String(data.days.at(-1)?.visits ?? 0)}
        hint={t('stats.todayHint')}
        delta={{ text: t('stats.yesterday', { count: data.days.at(-2)?.visits ?? 0 }), trend: 'none' }}
        vs={bestDay ? t('stats.record', { count: bestDay.visits, day: shortDay(bestDay.day) }) : ''}
      />
      <Kpi
        big
        title={t('home.week')}
        value={String(current.visits)}
        hint={t('stats.visitorsHint', { period: t('stats.periodLast', { days: WEEK }) })}
        delta={relativeDelta(current.visits, previous.visits)}
        vs={t('stats.vs', { days: WEEK })}
      />
    </div>
  )
}

/** Inbokade intervjuer, den närmaste först. Syns bara när det finns någon. */
function Interviews() {
  const { t } = useTranslation('admin')
  const jobs = useJobs()
  const booked = (jobs.data ?? [])
    .filter((j) => j.nextInterview !== null && !isClosed(j.status))
    .sort((a, b) => Date.parse(a.nextInterview!) - Date.parse(b.nextInterview!))
  if (booked.length === 0) return null
  return (
    <Panel title={t('home.interviews')} to="/admin/jobs" linkText={t('home.allJobs')}>
      <ul className="ah-list">
        {booked.map((j) => (
          <li key={j.id}>
            <span className="ah-main">
              <strong><Link to={`/admin/jobs/${j.id}`}>{j.company}</Link></strong>
              <span className="muted">{j.role ?? '–'}</span>
            </span>
            <time className="ah-when" dateTime={j.nextInterview!}>{clock(j.nextInterview!)}</time>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/** Sånt som är glömt eller kanske behöver en påminnelse. Varje rad länkar till stället där det går att fixa. */
function Attention({ now }: { now: number }) {
  const { t } = useTranslation('admin')
  const projects = useQuery({ queryKey: ['admin-projects'], queryFn: listAdminProjects, retry: false })
  const links = useTrackedLinks()
  const jobs = useJobs()
  const allJobs = jobs.data ?? []
  // En länk till ett jobb man redan fått nej på behöver ingen påminnelse.
  const closed = new Set(allJobs.filter((j) => isClosed(j.status)).map((j) => linkOf(j, allJobs, links.data ?? [])?.code))
  const today = todayIso()
  const rows = [
    ...allJobs.filter((j) => j.nextStepOn !== null && j.nextStepOn <= today && !isClosed(j.status)).map((j) => ({
      key: `job-${j.id}`,
      to: `/admin/jobs/${j.id}`,
      title: j.company,
      text: `${j.nextStep ?? t('jobs.followUp')} (${shortDay(j.nextStepOn!)})`,
    })),
    ...unopenedLinks((links.data ?? []).filter((l) => !closed.has(l.code)), now).map(({ link, days }) => ({
      key: `link-${link.code}`,
      to: '/admin/stats?tab=links',
      title: [link.company ?? link.code, link.role].filter(Boolean).join(' · '),
      text: t('home.attention.unopened', { count: days }),
    })),
    ...projectGaps(projects.data ?? []).map(({ project, missing }) => ({
      key: `project-${project.slug}`,
      to: `/admin/projects/${project.slug}`,
      title: project.title,
      text: t('home.attention.missing', { what: missing.map((m) => t(`home.attention.${m}`)).join(` ${t('home.attention.and')} `) }),
    })),
  ]
  // "Inget att åtgärda" får bara stå där när båda listorna faktiskt har hämtats.
  const complete = projects.data !== undefined && links.data !== undefined && jobs.data !== undefined
  return (
    <section className={rows.length > 0 ? 'admin-card ah-attention has-rows' : 'admin-card ah-attention'}>
      <h2>
        {t('home.attention.title')}
        {rows.length > 0 && <span className="ah-count">{rows.length}</span>}
      </h2>
      {projects.error && <AdminError error={projects.error} what={t('errors.what.projects')} />}
      {links.error && <AdminError error={links.error} what={t('errors.what.links')} />}
      {jobs.error && <AdminError error={jobs.error} what={t('errors.what.jobs')} />}
      {rows.length === 0 && (complete || projects.isPending || links.isPending || jobs.isPending) && (
        <p className="muted">{complete ? t('home.attention.none') : t('stats.fetching')}</p>
      )}
      <ul className="ah-todo">
        {rows.map((r) => (
          <li key={r.key}>
            <Link to={r.to}>
              <strong>{r.title}</strong>
              <span className="muted">{r.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface PanelProps {
  title: string
  to: string
  linkText: string
  children: ReactNode
}

function Panel({ title, to, linkText, children }: PanelProps) {
  return (
    <section className="admin-card ah-panel">
      <div className="ah-panel-head">
        <h2>{title}</h2>
        {/* Router-länkar scrollar inte till ett ankare, vanliga länkar gör det. */}
        {to.includes('#') ? <a href={to}>{linkText}</a> : <Link to={to}>{linkText}</Link>}
      </div>
      {children}
    </section>
  )
}

function Messages({ now }: { now: number }) {
  const { t } = useTranslation('admin')
  const { data, error } = useQuery({
    queryKey: ['contact-messages'],
    queryFn: listContactMessages,
    retry: false,
    staleTime: 60_000,
  })
  const unread = data?.filter((m) => !m.read) ?? []
  return (
    <Panel title={t('home.unread')} to="/admin/inbox" linkText={t('home.openInbox')}>
      {error && <AdminError error={error} what={t('errors.what.messages')} />}
      {!data && !error && <p className="muted">{t('inbox.loading')}</p>}
      {data && unread.length === 0 && <p className="muted">{t('home.noUnread')}</p>}
      <ul className="ah-list">
        {unread.slice(0, ROWS).map((m) => (
          <li key={m.id}>
            <span className="ah-main">
              <strong>{m.subject}</strong>
              <span className="muted">{m.company ? `${m.name} · ${m.company}` : m.name}</span>
            </span>
            <time className="ah-when" dateTime={m.receivedAt} title={clock(m.receivedAt)}>{relativeTime(m.receivedAt, now)}</time>
          </li>
        ))}
      </ul>
      {unread.length > ROWS && <p className="muted ah-more">{t('home.more', { count: unread.length - ROWS })}</p>}
    </Panel>
  )
}

/** Länkarna som öppnats, senaste besöket först. */
function lastOpened(links: TrackedLink[]): (TrackedLink & { lastVisit: string })[] {
  return links
    .filter((l): l is TrackedLink & { lastVisit: string } => l.visits > 0 && l.lastVisit !== null)
    .sort((a, b) => Date.parse(b.lastVisit) - Date.parse(a.lastVisit))
}

function Applications({ now }: { now: number }) {
  const { t } = useTranslation('admin')
  const { data, error } = useTrackedLinks()
  const opened = lastOpened(data ?? [])
  return (
    <Panel title={t('home.applications')} to="/admin/stats?tab=links" linkText={t('home.allLinks')}>
      {error && <AdminError error={error} what={t('errors.what.links')} />}
      {!data && !error && <p className="muted">{t('links.loading')}</p>}
      {data && opened.length === 0 && <p className="muted">{t('home.noOpened')}</p>}
      <ul className="ah-list">
        {opened.slice(0, ROWS).map((l) => (
          <li key={l.code}>
            <span className="ah-main">
              <strong>{l.company ?? l.code}</strong>
              <span className="muted">
                {[l.role, t('home.visits', { count: l.visits }), l.days.length > 1 && t('links.returned', { count: l.days.length })]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            <time className="ah-when" dateTime={l.lastVisit} title={clock(l.lastVisit)}>{relativeTime(l.lastVisit, now)}</time>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Machines() {
  const { t } = useTranslation('admin')
  const { t: site } = useTranslation()
  const { data, error, isPending } = useHomelab()
  const uptime = useUptime()
  const round = (v: number | null, unit: string) => (v === null ? '–' : `${Math.round(v)}${unit}`)
  return (
    <Panel title="Homelab" to="/#homelab" linkText={t('home.showOnSite')}>
      {isPending && <p className="muted">{site('homelab.loading')}</p>}
      {!data && error && <p className="error">{site('homelab.error')}</p>}
      {data && (data.stale || error) && <p className="muted">{site('homelab.stale')}</p>}
      <ul className="ah-list">
        {data?.nodes.map((n) => {
          const history = uptimeFor(uptime.data, n.id)
          return (
            <li key={n.id}>
              <span className="ah-main">
                <strong>{n.displayName}</strong>
                <span className="muted">
                  {n.online && `CPU ${round(n.cpuPercent, '%')} · ${round(n.tempC, '°')} · Disk ${round(n.diskPercent, '%')}`}
                  {n.online && history && ' · '}
                  {history && uptimeView(history).label}
                </span>
              </span>
              <span className={n.online ? 'st' : 'st off'}>{n.online ? 'ONLINE' : 'OFFLINE'}</span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Deploys({ now }: { now: number }) {
  const { t: site } = useTranslation()
  const { data, isPending } = useQuery({
    queryKey: ['deploys'],
    queryFn: getDeploys,
    refetchInterval: 5 * 60_000,
    retry: 1,
  })
  // Tidslinjen går från äldst till nyast, här ska den nyaste stå överst.
  const latest = toTimeline(data, now).slice(-ROWS).reverse()
  const { t } = useTranslation('admin')
  return (
    <Panel title={site('deploys.heading')} to="/#homelab" linkText={t('home.showOnSite')}>
      {latest.length === 0 && (
        <p className="muted">
          {isPending ? site('deploys.loading') : data?.available ? site('deploys.empty') : site('deploys.unreachable')}
        </p>
      )}
      <ul className="ah-list">
        {latest.map((d) => (
          <li key={d.key}>
            <span className="ah-main">
              <strong className="ah-commit" title={d.message}>{d.message}</strong>
              <span className="muted">{d.ago} · {d.duration} · <span className="mono">{d.shortSha}</span></span>
            </span>
            <span className={d.statusClass}>{d.statusText}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
