import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../../i18n'
import '../../i18n/admin'
import type { Job } from '../../api/jobs'
import { percent, ratio, shortDay } from '../admin/statsView'
import { type GroupRow, funnel, groupJobs, monthReport, monthsOf, perWeek, roleType, todayIso } from './jobsView'

const WEEKS = 26
const GROUP_ROWS = 8

export default function JobStats({ jobs }: { jobs: Job[] }) {
  const { t } = useTranslation('admin')
  const total = funnel(jobs)
  const steps = [
    { label: t('jobs.stats.sent'), count: total.sent },
    { label: t('jobs.stats.replied'), count: total.replied },
    { label: t('jobs.stats.interviewed'), count: total.interviewed },
    { label: t('jobs.stats.offered'), count: total.offered },
  ]
  const unknown = t('jobs.stats.unknown')
  return (
    <>
      <section className="admin-card">
        <h2>{t('jobs.stats.funnel')}</h2>
        <ul className="job-funnel">
          {steps.map((s) => (
            <li key={s.label}>
              <span>{s.label}</span>
              <strong>{s.count}</strong>
              <span className="muted">{percent(ratio(s.count, total.sent))}</span>
              <i aria-hidden="true"><b style={{ width: `${(s.count / Math.max(1, total.sent)) * 100}%` }} /></i>
            </li>
          ))}
        </ul>
        <p className="muted job-note">{t('jobs.stats.basis')}</p>
      </section>
      <Weeks jobs={jobs} />
      <div className="job-groups">
        <Groups title={t('jobs.stats.bySource')} rows={groupJobs(jobs, (j) => [j.source ?? unknown])} />
        <Groups title={t('jobs.stats.byRole')} rows={groupJobs(jobs, (j) => [roleType(j.role) ?? unknown])} />
        <Groups title={t('jobs.stats.byTech')} rows={groupJobs(jobs, (j) => j.technologies)} empty={t('jobs.stats.noTech')} />
        <MonthReport jobs={jobs} />
      </div>
    </>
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
            <i style={{ height: `${(w.count / max) * 100}%` }} />
            <small>{(weeks.length - 1 - i) % 5 === 0 && shortDay(w.start)}</small>
          </div>
        ))}
      </div>
    </section>
  )
}

function Groups({ title, rows, empty }: { title: string; rows: GroupRow[]; empty?: string }) {
  const { t } = useTranslation('admin')
  return (
    <section className="admin-card">
      <h2>{title}</h2>
      {rows.length === 0 ? <p className="muted">{empty ?? t('stats.noData')}</p> : (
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
