import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { JOB_STATUSES, type Job, type JobStatus } from '../../api/jobs'

interface StatusSelectProps {
  job: Job
  disabled: boolean
  onChange: (status: JobStatus) => void
}

/** Statusen som en färgad lista att byta i. */
export default function StatusSelect({ job, disabled, onChange }: StatusSelectProps) {
  const { t } = useTranslation('admin')
  return (
    <select
      className={`job-status is-${job.status.toLowerCase()}`}
      aria-label={t('jobs.statusOf', { company: job.company })}
      value={job.status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as JobStatus)}
    >
      {JOB_STATUSES.map((s) => <option key={s} value={s}>{t(`jobs.status.${s}`)}</option>)}
    </select>
  )
}
