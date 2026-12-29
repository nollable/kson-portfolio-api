import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import '../i18n/admin'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import Reveal from '../components/Reveal'
import { useNow } from '../hooks/useNow'
import { useCloseGuard } from '../hooks/useUnsavedChanges'
import { JOB_STATUSES, type JobStatus } from '../api/jobs'
import JobBoard from '../components/jobs/JobBoard'
import JobList from '../components/jobs/JobList'
import JobSheet from '../components/jobs/JobSheet'
import JobStats from '../components/jobs/JobStats'
import LetterTemplates from '../components/jobs/LetterTemplates'
import QuickAdd from '../components/jobs/QuickAdd'
import { useJobs, usePrefetchLetters, useSetStatus, useTrackedLinks } from '../components/jobs/useJobs'
import './AdminProjectsPage.css'
import './AdminJobs.css'

const TABS = ['list', 'board', 'letters', 'stats'] as const
type Tab = (typeof TABS)[number]
const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab === value)

const isStatus = (value: string | null): value is JobStatus => JOB_STATUSES.some((s) => s === value)

/** Jobbsöket. I produktion ligger /admin och /api/admin bakom Cloudflare Access. */
export default function AdminJobsPage() {
  const { t } = useTranslation('admin')
  const now = useNow(60_000)
  const jobs = useJobs()
  const links = useTrackedLinks()
  const setStatus = useSetStatus()
  const prefetchLetters = usePrefetchLetters()
  const [adding, setAdding] = useState(false)
  const { onChanged, mayClose } = useCloseGuard()
  const toggleAdding = async () => {
    if (!adding || await mayClose()) setAdding(!adding)
  }
  const [params, setParams] = useSearchParams()
  const wanted = params.get('tab')
  const tab: Tab = isTab(wanted) ? wanted : 'list'

  const wantedStatus = params.get('status')
  const status = isStatus(wantedStatus) ? wantedStatus : null
  const showStatus = (next: JobStatus | null) => setParams(next ? { status: next } : {}, { viewTransition: tab !== 'list', preventScrollReset: true })

  const busyId = setStatus.isPending ? setStatus.variables.id : null
  const changeStatus = (id: number, next: JobStatus) => setStatus.mutate({ id, status: next })
  const data = jobs.data

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('jobs.title')}</h1>
        </div>
        <button type="button" className="btn primary job-new" aria-expanded={adding} onClick={() => void toggleAdding()}>
          {adding ? t('common.close') : t('jobs.new')}
        </button>
      </div>

      {/* Samma ruta i rutnätet, annars hoppar mellanrummet till när formuläret fälls ut. */}
      <div>
        <Reveal open={adding} className="job-quick-reveal">
          <QuickAdd jobs={data ?? []} links={links.data ?? []} onChanged={onChanged} />
        </Reveal>

        <div className="job-bar">
          <div className="job-tabs" role="group" aria-label={t('jobs.views')}>
            {TABS.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onPointerEnter={id === 'letters' ? prefetchLetters : undefined}
                onFocus={id === 'letters' ? prefetchLetters : undefined}
                onClick={() => setParams(id === 'list' ? {} : { tab: id }, { viewTransition: true, preventScrollReset: true })}
              >
                {t(`jobs.tab.${id}`)}
              </button>
            ))}
          </div>
          <JobSheet />
        </div>
      </div>

      {/* Allt under flikarna. Övergången mellan flikarna ligger i AdminJobs.css. */}
      <div className="job-view">
        {tab === 'letters' && <LetterTemplates />}

        {jobs.error && <AdminError error={jobs.error} what={t('errors.what.jobs')} />}
        {setStatus.error && <AdminError error={setStatus.error} what={t('errors.what.saveChange')} />}
        {tab !== 'letters' && jobs.isPending && !jobs.error && <p className="muted">{t('jobs.loading')}</p>}
        {tab !== 'letters' && data && data.length === 0 && <p className="muted">{t('jobs.empty')}</p>}

        {data && data.length > 0 && tab === 'list' && (
          <JobList jobs={data} links={links.data ?? []} now={now} busyId={busyId} status={status} onFilter={showStatus} onStatus={changeStatus} />
        )}
        {data && data.length > 0 && tab === 'board' && <JobBoard jobs={data} busyId={busyId} onStatus={changeStatus} onShow={showStatus} />}
        {data && data.length > 0 && tab === 'stats' && <JobStats jobs={data} onShow={showStatus} />}
      </div>
    </div>
  )
}
