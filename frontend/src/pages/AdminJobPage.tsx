import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import '../i18n/admin'
import { deleteJob, getJob } from '../api/jobs'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { relativeTime, shortDay } from '../components/admin/statsView'
import { forgetUnsavedChanges } from '../hooks/useUnsavedChanges'
import { useNow } from '../hooks/useNow'
import JobForm from '../components/jobs/JobForm'
import { JobHistory, JobInterviews } from '../components/jobs/JobTimeline'
import StatusSelect from '../components/jobs/StatusSelect'
import { linkOf, sameCompany } from '../components/jobs/jobsView'
import { JOBS_KEY, jobKey, useJobs, useSetStatus, useTrackedLinks } from '../components/jobs/useJobs'
import './AdminProjectsPage.css'
import './AdminJobs.css'

/** En ansökan med allt om den. */
export default function AdminJobPage() {
  const { t } = useTranslation('admin')
  const id = Number(useParams().id)
  const now = useNow(60_000)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: file, error, isPending } = useQuery({ queryKey: jobKey(id), queryFn: () => getJob(id), retry: false })
  const jobs = useJobs()
  const links = useTrackedLinks()
  const setStatus = useSetStatus()
  const [confirming, setConfirming] = useState(false)
  const remove = useMutation({
    mutationFn: () => deleteJob(id),
    onSuccess: async () => {
      forgetUnsavedChanges()
      queryClient.removeQueries({ queryKey: jobKey(id) })
      await queryClient.invalidateQueries({ queryKey: JOBS_KEY })
      navigate('/admin/jobs', { viewTransition: true })
    },
  })

  const job = file?.job
  const all = jobs.data ?? []
  const link = job ? linkOf(job, all, links.data ?? []) : null
  const others = job ? sameCompany(all, job.company).filter((j) => j.id !== job.id) : []
  const failure = setStatus.error ?? remove.error

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <Link viewTransition className="job-back" to="/admin/jobs">{t('jobs.back')}</Link>
          <h1>{job?.company ?? '…'}</h1>
          {job?.role && <p className="muted">{job.role}</p>}
        </div>
        {job && (
          <div className="job-head-actions">
            {job.url && <a className="ap-btn" href={job.url} target="_blank" rel="noreferrer">{t('jobs.openAd')}</a>}
            <StatusSelect job={job} disabled={setStatus.isPending} onChange={(status) => setStatus.mutate({ id, status })} />
          </div>
        )}
      </div>

      {error && <AdminError error={error} what={t('errors.what.job')} />}
      {failure && <AdminError error={failure} what={t('errors.what.saveChange')} />}
      {isPending && !error && <p className="muted">{t('jobs.loading')}</p>}

      {file && job && (
        <div className="job-page">
          <JobForm key={job.id} job={job} links={links.data ?? []} />
          <div className="job-side">
            <JobHistory file={file} />
            <JobInterviews file={file} />
            {link && (
              <section className="admin-card">
                <h2>{t('jobs.linkTitle')}</h2>
                <p><code>?r={link.code}</code></p>
                <p className="muted">
                  {link.visits > 0
                    ? [t('home.visits', { count: link.visits }), link.lastVisit && relativeTime(link.lastVisit, now), ...link.places].filter(Boolean).join(' · ')
                    : t('links.notOpened')}
                </p>
              </section>
            )}
            {others.length > 0 && (
              <section className="admin-card">
                <h2>{t('jobs.sameCompany')}</h2>
                <ul className="job-others">
                  {others.map((j) => (
                    <li key={j.id}>
                      <Link viewTransition to={`/admin/jobs/${j.id}`}>{j.role ?? '–'}</Link>
                      <span className="muted">{shortDay(j.appliedOn)} · {t(`jobs.status.${j.status}`)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <div className="job-delete">
              {confirming ? (
                <>
                  <span className="ap-confirm">{t('projects.confirmDelete')}</span>
                  <button type="button" className="ap-btn danger" disabled={remove.isPending} onClick={() => remove.mutate()}>{t('projects.yesDelete')}</button>
                  <button type="button" className="ap-btn" onClick={() => setConfirming(false)}>{t('common.cancel')}</button>
                </>
              ) : (
                <button type="button" className="ap-btn danger" onClick={() => setConfirming(true)}>{t('jobs.delete')}</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
