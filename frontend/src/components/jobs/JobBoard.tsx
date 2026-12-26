import { type DragEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import '../../i18n/admin'
import { JOB_STATUSES, type Job, type JobStatus } from '../../api/jobs'
import { clock, shortDay } from '../admin/statsView'

/** Det som pågår får en egen kolumn. */
const ACTIVE: JobStatus[] = ['SENT', 'REPLIED', 'INTERVIEW', 'OFFER']
/** Avslutade är oftast hundratals, så de är bara fält att släppa kort på. */
const CLOSED: JobStatus[] = ['REJECTED', 'GHOSTED', 'WITHDRAWN']

interface JobBoardProps {
  jobs: Job[]
  busyId: number | null
  onStatus: (id: number, status: JobStatus) => void
  /** Öppnar listan med bara den statusen. */
  onShow: (status: JobStatus) => void
}

/** Tavlan. Kort dras med mus. På mobil och med tangentbord flyttas de med ⋯ på kortet. */
export default function JobBoard({ jobs, busyId, onStatus, onShow }: JobBoardProps) {
  const { t } = useTranslation('admin')
  const [dragged, setDragged] = useState<Job | null>(null)
  const [over, setOver] = useState<JobStatus | null>(null)

  const stop = () => {
    setDragged(null)
    setOver(null)
  }
  const dropOn = (status: JobStatus) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragged) return
      e.preventDefault()
      setOver(status)
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      if (dragged && dragged.status !== status) onStatus(dragged.id, status)
      stop()
    },
  })
  const classOf = (base: string, status: JobStatus) =>
    `${base} is-${status.toLowerCase()}${over === status && dragged?.status !== status ? ' is-over' : ''}`

  return (
    <div className="job-board">
      <div className="job-columns">
        {ACTIVE.map((status) => {
          const column = jobs.filter((j) => j.status === status)
          return (
            <section key={status} className={classOf('job-column', status)} {...dropOn(status)}>
              <h2>{t(`jobs.status.${status}`)} <span>{column.length}</span></h2>
              <div className="job-cards">
                {column.length === 0 && <p className="job-empty">{t('jobs.dropHere')}</p>}
                {column.map((job) => (
                  <article
                    key={job.id}
                    className={dragged?.id === job.id ? 'job-card is-dragged' : 'job-card'}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', job.company)
                      setDragged(job)
                    }}
                    onDragEnd={stop}
                  >
                    <div>
                      <Link viewTransition to={`/admin/jobs/${job.id}`} draggable={false}>{job.company}</Link>
                      {job.role && <span className="job-role">{job.role}</span>}
                      <span className="job-meta">
                        {job.nextInterview ? t('jobs.interviewAt', { when: clock(job.nextInterview) }) : shortDay(job.appliedOn)}
                      </span>
                    </div>
                    {/* En riktig select under ⋯, så att den fungerar med finger, tangentbord och skärmläsare. */}
                    <label className="job-move">
                      <span aria-hidden="true">⋯</span>
                      <select
                        aria-label={t('jobs.statusOf', { company: job.company })}
                        value={job.status}
                        disabled={busyId === job.id}
                        onChange={(e) => onStatus(job.id, e.target.value as JobStatus)}
                      >
                        {JOB_STATUSES.map((s) => <option key={s} value={s}>{t(`jobs.status.${s}`)}</option>)}
                      </select>
                    </label>
                  </article>
                ))}
              </div>
            </section>
          )
        })}
      </div>
      <div className="job-closed">
        {CLOSED.map((status) => (
          <button
            key={status}
            type="button"
            className={classOf('job-zone', status)}
            title={t('jobs.showInList')}
            onClick={() => onShow(status)}
            {...dropOn(status)}
          >
            {t(`jobs.status.${status}`)} <span>{jobs.filter((j) => j.status === status).length}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
