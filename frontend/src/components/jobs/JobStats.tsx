import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import i18n from '../../i18n'
import '../../i18n/admin'
import type { Job, JobStatus } from '../../api/jobs'
import { percent, ratio, shortDay } from '../admin/statsView'
import Donut from './Donut'
import ReplyRate from './ReplyRate'
import { FOLLOW_UP_DAYS, byStatus, daysSinceLast, replyTimes, splitReplies, toFollowUp, topSlices } from './jobCharts'
import { type GroupRow, funnel, groupJobs, monthReport, monthsOf, perWeek, roleType, todayIso } from './jobsView'
import '../admin/Kpi.css'
import './JobCharts.css'

const WEEKS = 26
const GROUP_ROWS = 8
const FOLLOW_ROWS = 5

/** Samma färger som på tavlan och i listan. Ghostad och tackade nej är båda grå där, men måste gå att skilja åt här. */
const STATUS_COLORS: Record<JobStatus, string> = {
  SENT: 'var(--lan)', REPLIED: '#c4a1ff', INTERVIEW: 'var(--warn)', OFFER: 'var(--ok)', REJECTED: 'var(--danger)',
  GHOSTED: 'var(--muted)', WITHDRAWN: '#5b6779',
}
/** Cirkeln visar var ansökningarna står nu och säger det tydligare än rullistorna. Övriga statusar heter som vanligt. */
const NOW_LABELS: Partial<Record<JobStatus, 'jobs.stats.nowSent' | 'jobs.stats.nowReplied' | 'jobs.stats.nowWithdrawn'>> = {
  SENT: 'jobs.stats.nowSent', REPLIED: 'jobs.stats.nowReplied', WITHDRAWN: 'jobs.stats.nowWithdrawn',
}
/** Valda för att gå att skilja åt på mörk bakgrund, även för färgblinda. Ordningen spelar roll. */
const GROUP_COLORS = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181'] as const
const REST_COLOR = '#5b6779'

interface JobStatsProps {
  jobs: Job[]
  /** Öppnar listan med bara den statusen. */
  onShow: (status: JobStatus) => void
}

export default function JobStats({ jobs, onShow }: JobStatsProps) {
  const { t } = useTranslation('admin')
  const total = funnel(jobs)
  const { positive, onlyNo } = splitReplies(jobs)
  const steps: { label: string; count: number; className?: string }[] = [
    { label: t('jobs.stats.sent'), count: total.sent },
    { label: t('jobs.stats.replied'), count: total.replied },
    { label: t('jobs.stats.positive'), count: positive, className: 'is-part' },
    { label: t('jobs.stats.onlyNo'), count: onlyNo, className: 'is-part is-no' },
    { label: t('jobs.stats.interviewed'), count: total.interviewed },
    { label: t('jobs.stats.offered'), count: total.offered },
  ]
  const statuses = byStatus(jobs)
  const unknown = t('jobs.stats.unknown')
  return (
    <>
      <Numbers jobs={jobs} />
      <div className="job-pair">
        <section className="admin-card">
          <h2>{t('jobs.stats.funnel')}</h2>
          <ul className="job-funnel">
            {steps.map((s) => (
              <li key={s.label} className={s.className}>
                <span>{s.label}</span>
                <strong>{s.count}</strong>
                <span className="muted">{percent(ratio(s.count, total.sent))}</span>
                <i aria-hidden="true"><b style={{ width: `${(s.count / Math.max(1, total.sent)) * 100}%` }} /></i>
              </li>
            ))}
          </ul>
          <p className="muted job-note">{t('jobs.stats.basis')}</p>
        </section>
        <section className="admin-card job-now">
          <h2>{t('jobs.stats.now')}</h2>
          <Donut
            slices={statuses.map((s) => ({ key: s.status, label: t(NOW_LABELS[s.status] ?? `jobs.status.${s.status}`), count: s.count, color: STATUS_COLORS[s.status] }))}
            unit={t('jobs.stats.applications')}
            onPick={(key) => {
              const picked = statuses.find((s) => s.status === key)
              if (picked) onShow(picked.status)
            }}
          />
          <p className="muted job-note">{t('jobs.stats.nowNote')}</p>
        </section>
      </div>
      <FollowUps jobs={jobs} />
      <Weeks jobs={jobs} />
      <div className="job-pair">
        <ReplyRate jobs={jobs} />
        <ReplyTime jobs={jobs} />
      </div>
      <div className="job-groups">
        <Groups title={t('jobs.stats.bySource')} rows={groupJobs(jobs, (j) => [j.source ?? unknown])} circle />
        <Groups title={t('jobs.stats.byRole')} rows={groupJobs(jobs, (j) => [roleType(j.role) ?? unknown])} circle />
        <Groups title={t('jobs.stats.byTech')} rows={groupJobs(jobs, (j) => j.technologies)} empty={t('jobs.stats.noTech')} />
        <MonthReport jobs={jobs} />
      </div>
    </>
  )
}

/** Nyckeltalen överst. */
function Numbers({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const today = todayIso()
  const [lastWeek, thisWeek] = perWeek(jobs, today, 2)
  const since = daysSinceLast(jobs, today)
  const numbers = [
    { title: t('jobs.stats.thisWeek'), value: thisWeek.count, sub: t('jobs.stats.lastWeek', { count: lastWeek.count }) },
    { title: t('jobs.stats.waiting'), value: jobs.filter((j) => j.status === 'SENT').length },
    { title: t('jobs.stats.booked'), value: jobs.filter((j) => j.nextInterview).length },
    { title: t('jobs.stats.sinceLast'), value: since ?? '–', sub: since === null ? undefined : t('jobs.stats.dayUnit', { count: since }) },
  ]
  return (
    <div className="kpi-row">
      {numbers.map((n) => (
        <div key={n.title} className="admin-card kpi">
          <div className="kpi-head"><h3>{n.title}</h3></div>
          <div className="kpi-value">{n.value}{n.sub && <span className="kpi-sub">{n.sub}</span>}</div>
        </div>
      ))}
    </div>
  )
}

/** Ansökningar som väntat länge på svar, med länk till var och en. */
function FollowUps({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const [all, setAll] = useState(false)
  const waiting = toFollowUp(jobs, todayIso())
  return (
    <section className="admin-card">
      <h2>{t('jobs.stats.followUp')}{waiting.length > 0 && ` (${waiting.length})`}</h2>
      {waiting.length === 0 ? <p className="muted">{t('jobs.stats.noFollowUp', { days: FOLLOW_UP_DAYS })}</p> : (
        <ul className="follow">
          {(all ? waiting : waiting.slice(0, FOLLOW_ROWS)).map(({ job, days }) => (
            <li key={job.id}>
              <Link viewTransition to={`/admin/jobs/${job.id}`}>
                <strong>{job.company}</strong>
                <span className="muted">{[job.role, shortDay(job.appliedOn)].filter(Boolean).join(' · ')}</span>
                <b>{t('jobs.stats.waited', { count: days })}</b>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {!all && waiting.length > FOLLOW_ROWS && (
        <button type="button" className="inbox-btn" onClick={() => setAll(true)}>{t('jobs.stats.showAll', { count: waiting.length })}</button>
      )}
    </section>
  )
}

/** Hur många dagar det brukar ta att få svar. */
function ReplyTime({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const { known, median, buckets } = replyTimes(jobs)
  const max = Math.max(1, ...buckets.map((b) => b.count))
  return (
    <section className="admin-card">
      <h2>{t('jobs.stats.replyTime')}</h2>
      {median === null ? <p className="muted">{t('jobs.stats.noReplyTime')}</p> : (
        <>
          <p className="reply-median"><strong>{median}</strong> {t('jobs.stats.median', { count: median })}</p>
          <ul className="reply-bars">
            {buckets.map((b) => (
              <li key={b.from}>
                <span>{t('jobs.stats.dayRange', { range: b.to === Infinity ? `${b.from}+` : `${b.from}–${b.to}` })}</span>
                <i style={{ width: `${(b.count / max) * 100}%` }} aria-hidden="true" />
                <b>{b.count}</b>
              </li>
            ))}
          </ul>
          <p className="muted job-note">{t('jobs.stats.replyTimeNote', { count: known })}</p>
        </>
      )}
    </section>
  )
}

function Weeks({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const weeks = perWeek(jobs, todayIso(), WEEKS)
  const max = Math.max(1, ...weeks.map((w) => w.count))
  return (
    <section className="admin-card">
      <h2>{t('jobs.stats.perWeek')}</h2>
      <div className="job-weeks">
        {weeks.map((w, i) => (
          <div key={w.start} title={t('jobs.stats.week', { day: shortDay(w.start), count: w.count })}>
            <span className="job-week-count">{w.count > 0 && w.count}</span>
            {/* 46 px är siffran ovanför och datumet under. Utan dem trycks de högsta staplarna ihop. */}
            <i style={{ height: `calc((100% - 46px) * ${w.count / max})` }} />
            <small>{(weeks.length - 1 - i) % 5 === 0 && shortDay(w.start)}</small>
          </div>
        ))}
      </div>
    </section>
  )
}

interface GroupsProps {
  title: string
  rows: GroupRow[]
  empty?: string
  /** Går att visa som cirkel. Bara när varje ansökan hör till en enda grupp, annars blir summan fel. */
  circle?: boolean
}

function Groups({ title, rows, empty, circle = false }: GroupsProps) {
  const { t } = useTranslation('admin')
  const [view, setView] = useState<'circle' | 'table'>(circle ? 'circle' : 'table')
  return (
    <section className="admin-card">
      <div className="job-card-head">
        <h2>{title}</h2>
        {circle && rows.length > 0 && (
          <div className="job-tabs" role="group" aria-label={t('jobs.stats.showAs', { title })}>
            {(['circle', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}>{t(`jobs.stats.${v}`)}</button>
            ))}
          </div>
        )}
      </div>
      {rows.length === 0 ? <p className="muted">{empty ?? t('stats.noData')}</p> : view === 'circle' ? (
        <Donut slices={topSlices(rows, GROUP_COLORS, { label: t('jobs.stats.rest'), color: REST_COLOR })} unit={t('jobs.stats.applications')} />
      ) : (
        <table className="job-table">
          <thead>
            <tr>
              <th />
              <th>{t('jobs.stats.sent')}</th>
              <th>{t('jobs.stats.replied')}</th>
              <th>{t('jobs.stats.interviewed')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, GROUP_ROWS).map((r) => (
              <tr key={r.label}>
                <th scope="row">{r.label}</th>
                <td>{r.sent}</td>
                <td>{r.replied} <span className="muted">{percent(ratio(r.replied, r.sent))}</span></td>
                <td>{r.interviewed} <span className="muted">{percent(ratio(r.interviewed, r.sent))}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function MonthReport({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const months = monthsOf(jobs)
  const [chosen, setChosen] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const month = chosen ?? months[0] ?? ''
  const text = monthReport(jobs, month)
  const name = (m: string) =>
    new Intl.DateTimeFormat(i18n.t('locale'), { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`))

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="admin-card">
      <h2>{t('jobs.stats.month')}</h2>
      {months.length === 0 ? <p className="muted">{t('stats.noData')}</p> : (
        <>
          <div className="job-month">
            <select
              value={month}
              aria-label={t('jobs.stats.month')}
              onChange={(e) => {
                setChosen(e.target.value)
                setCopied(false)
              }}
            >
              {months.map((m) => <option key={m} value={m}>{name(m)}</option>)}
            </select>
            <button type="button" className="inbox-btn" onClick={() => void copy()}>{copied ? t('links.copied') : t('links.copy')}</button>
          </div>
          <textarea className="job-report" readOnly value={text} rows={8} aria-label={name(month)} />
        </>
      )}
    </section>
  )
}
