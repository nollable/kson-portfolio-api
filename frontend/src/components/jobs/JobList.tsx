import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import '../../i18n/admin'
import { JOB_STATUSES, type Job, type JobStatus } from '../../api/jobs'
import type { TrackedLink } from '../../api/types'
import { clock, relativeTime, shortDay } from '../admin/statsView'
import StatusSelect from './StatusSelect'
import { linkOf, matches } from './jobsView'
import { TextInput } from '../form/TextInput'

const PAGE = 40

interface JobListProps {
  jobs: Job[]
  links: TrackedLink[]
  now: number
  busyId: number | null
  /** null = alla */
  status: JobStatus | null
  onFilter: (status: JobStatus | null) => void
  onStatus: (id: number, status: JobStatus) => void
}

export default function JobList({ jobs, links, now, busyId, status, onFilter, onStatus }: JobListProps) {
  const { t } = useTranslation('admin')
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(PAGE)

  const found = jobs.filter((j) => matches(j, query))
  const shown = status ? found.filter((j) => j.status === status) : found
  const filter = (next: JobStatus | null) => {
    onFilter(next)
    setLimit(PAGE)
  }

  return (
    <>
      <div className="job-tools">
        <TextInput
          type="search"
          className="job-search"
          value={query}
          placeholder={t('jobs.search')}
          aria-label={t('jobs.search')}
          onChange={(e) => {
            setQuery(e.target.value)
            setLimit(PAGE)
          }}
        />
        <div className="job-filters" role="group" aria-label={t('jobs.filter')}>
          <button type="button" aria-pressed={status === null} onClick={() => filter(null)}>
            {t('jobs.all')} <span>{found.length}</span>
          </button>
          {JOB_STATUSES.map((s) => {
            const count = found.filter((j) => j.status === s).length
            if (count === 0 && s !== status) return null
            return (
              <button key={s} type="button" aria-pressed={status === s} onClick={() => filter(s)}>
                {t(`jobs.status.${s}`)} <span>{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      {shown.length === 0 && <p className="muted">{t('jobs.noMatch')}</p>}
      <ul className="job-list">
        {shown.slice(0, limit).map((job) => {
          const link = linkOf(job, jobs, links)
          return (
            <li key={job.id} className="job-row">
              <div className="job-main">
                <Link viewTransition to={`/admin/jobs/${job.id}`}>{job.company}</Link>
                {job.rating && <span className="job-stars" title={t('jobs.ratingOf', { rating: job.rating })}>{'★'.repeat(job.rating)}</span>}
                <span className="job-role">{job.role ?? '–'}</span>
                <span className="job-meta">
                  {[shortDay(job.appliedOn), job.source, job.location, job.workMode && t(`jobs.mode.${job.workMode}`)].filter(Boolean).join(' · ')}
                </span>
              </div>
              <div className="job-signals">
                {job.nextInterview && <span className="job-chip is-interview">{t('jobs.interviewAt', { when: clock(job.nextInterview) })}</span>}
                {link && (
                  <span className={link.visits > 0 ? 'job-chip is-visited' : 'job-chip'}
                    title={link.lastVisit ? t('jobs.lastVisit', { when: relativeTime(link.lastVisit, now) }) : undefined}>
                    {link.visits > 0 ? t('home.visits', { count: link.visits }) : t('links.notOpened')}
                  </span>
                )}
                {job.url && <a href={job.url} target="_blank" rel="noreferrer">{t('jobs.ad')}</a>}
              </div>
              <StatusSelect job={job} disabled={busyId === job.id} onChange={(s) => onStatus(job.id, s)} />
            </li>
          )
        })}
      </ul>
      {shown.length > limit && (
        <button type="button" className="inbox-btn job-more" onClick={() => setLimit(limit + PAGE)}>
          {t('jobs.showMore', { count: shown.length - limit })}
        </button>
      )}
    </>
  )
}
