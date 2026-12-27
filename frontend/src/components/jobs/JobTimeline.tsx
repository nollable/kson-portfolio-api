import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import '../../i18n/admin'
import {
  type Interview, JOB_STATUSES, type JobFile, type JobStatus, addInterview, deleteInterview, deleteJobEvent, updateInterview,
} from '../../api/jobs'
import { clock, shortDay } from '../admin/statsView'
import { isChanged, useCloseGuard, useReportChanges, useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { todayIso } from './jobsView'
import { useSetStatus, useStoreJob } from './useJobs'
import { TextArea, TextInput } from '../form/TextInput'

/** Historiken: varje byte av status, äldst först, och formuläret för nästa. */
export function JobHistory({ file }: { file: JobFile }) {
  const { t } = useTranslation('admin')
  const store = useStoreJob()
  const { job, events } = file
  const [status, setStatus] = useState<JobStatus>('REPLIED')
  const [on, setOn] = useState(todayIso)
  const [note, setNote] = useState('')
  const [saved, setSaved] = useState({ status, on, note })
  useUnsavedChanges(isChanged(saved, { status, on, note }))
  const add = useSetStatus()
  const remove = useMutation({ mutationFn: (eventId: number) => deleteJobEvent(job.id, eventId), onSuccess: store })
  const error = add.error ?? remove.error

  function submit(e: FormEvent) {
    e.preventDefault()
    add.mutate({ id: job.id, status, on, note: note || null }, {
      onSuccess: () => {
        setNote('')
        setSaved({ status, on, note: '' })
      },
    })
  }

  return (
    <section className="admin-card">
      <h2>{t('jobs.history')}</h2>
      <ol className="job-timeline">
        {events.map((event, i) => (
          <li key={event.id} className={`is-${event.status.toLowerCase()}`}>
            <strong>{t(`jobs.status.${event.status}`)}</strong>
            <span className="muted">{shortDay(event.on)}</span>
            {i > 0 && (
              <button type="button" className="job-x" aria-label={t('jobs.removeStatus', { status: t(`jobs.status.${event.status}`) })}
                disabled={remove.isPending} onClick={() => remove.mutate(event.id)}>×</button>
            )}
            {event.note && <p>{event.note}</p>}
          </li>
        ))}
        {/* Ghostad räknas ut av sig själv och finns därför inte bland de sparade. */}
        {job.status === 'GHOSTED' && events.at(-1)?.status === 'SENT' && (
          <li className="is-ghosted"><strong>{t('jobs.status.GHOSTED')}</strong><span className="muted">{t('jobs.autoGhosted')}</span></li>
        )}
      </ol>
      <form className="af job-mini" onSubmit={submit}>
        <select value={status} aria-label={t('jobs.newStatus')} onChange={(e) => setStatus(e.target.value as JobStatus)}>
          {JOB_STATUSES.map((s) => <option key={s} value={s}>{t(`jobs.status.${s}`)}</option>)}
        </select>
        <input type="date" value={on} min={job.appliedOn} aria-label={t('jobs.day')} onChange={(e) => setOn(e.target.value)} required />
        <TextInput value={note} placeholder={t('jobs.note')} aria-label={t('jobs.note')} maxLength={500} onChange={(e) => setNote(e.target.value)} />
        <button type="submit" className="inbox-btn" disabled={add.isPending}>{t('jobs.addStatus')}</button>
      </form>
      {error && <p className="error">{t('jobs.saveFailed', { message: error.message })}</p>}
    </section>
  )
}

/** ISO-tid till det datetime-local vill ha, i webbläsarens tidszon. */
const toLocal = (iso: string) => {
  const d = new Date(iso)
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

const idOf = (open: Interview | 'new' | null) => (open === null || open === 'new' ? open : open.id)

export function JobInterviews({ file }: { file: JobFile }) {
  const { t } = useTranslation('admin')
  // null = stängt, 'new' = en ny, annars intervjun som ändras.
  const [open, setOpen] = useState<Interview | 'new' | null>(null)
  const { onChanged, mayClose } = useCloseGuard()
  /** Byter till en annan intervju eller stänger. Samma intervju igen rör inte det som är skrivet. */
  const show = async (next: Interview | 'new' | null) => {
    if (idOf(next) === idOf(open) || await mayClose()) setOpen(next)
  }
  return (
    <section className="admin-card">
      <div className="job-part-head">
        <h2>{t('jobs.interviews')}</h2>
        <button type="button" className="inbox-btn" onClick={() => void show(open === null ? 'new' : null)}>
          {open === null ? t('jobs.bookInterview') : t('common.close')}
        </button>
      </div>
      {file.interviews.length === 0 && open === null && <p className="muted">{t('jobs.noInterviews')}</p>}
      <ul className="job-interviews">
        {file.interviews.map((i) => (
          <li key={i.id}>
            <button type="button" onClick={() => void show(i)}>
              <strong>{clock(i.startsAt)}</strong>
              <span>{[i.kind, i.place].filter(Boolean).join(' · ')}</span>
              {i.notes && <span className="muted">{i.notes}</span>}
            </button>
          </li>
        ))}
      </ul>
      {open !== null && (
        <InterviewForm
          key={idOf(open)}
          jobId={file.job.id}
          interview={open === 'new' ? null : open}
          onChanged={onChanged}
          onDone={() => setOpen(null)}
        />
      )}
    </section>
  )
}

interface InterviewFormProps {
  jobId: number
  interview: Interview | null
  /** Om något är ändrat som inte är sparat. */
  onChanged: (changed: boolean) => void
  onDone: () => void
}

function InterviewForm({ jobId, interview, onChanged, onDone }: InterviewFormProps) {
  const { t } = useTranslation('admin')
  const store = useStoreJob()
  const [startsAt, setStartsAt] = useState(interview ? toLocal(interview.startsAt) : '')
  const [kind, setKind] = useState(interview?.kind ?? '')
  const [place, setPlace] = useState(interview?.place ?? '')
  const [notes, setNotes] = useState(interview?.notes ?? '')
  const [initial] = useState({ startsAt, kind, place, notes })
  const changed = isChanged(initial, { startsAt, kind, place, notes })
  useUnsavedChanges(changed)
  useReportChanges(changed, onChanged)
  const onSuccess = (file: JobFile) => {
    store(file)
    onDone()
  }
  const save = useMutation({
    mutationFn: () => {
      const input = { startsAt: new Date(startsAt).toISOString(), kind: kind || null, place: place || null, notes: notes || null }
      return interview ? updateInterview(jobId, interview.id, input) : addInterview(jobId, input)
    },
    onSuccess,
  })
  const remove = useMutation({ mutationFn: (id: number) => deleteInterview(jobId, id), onSuccess })
  const busy = save.isPending || remove.isPending
  const error = save.error ?? remove.error

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate()
  }

  return (
    <form className="af job-interview-form" onSubmit={submit}>
      <label className="af-field">
        <span className="af-label">{t('jobs.when')}</span>
        <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
      </label>
      <label className="af-field">
        <span className="af-label">{t('jobs.kind')}</span>
        <TextInput value={kind} onChange={(e) => setKind(e.target.value)} maxLength={100} placeholder={t('jobs.kindExample')} />
      </label>
      <label className="af-field is-wide">
        <span className="af-label">{t('jobs.place')}</span>
        <TextInput value={place} onChange={(e) => setPlace(e.target.value)} maxLength={500} />
      </label>
      <label className="af-field is-wide">
        <span className="af-label">{t('jobs.field.notes')}</span>
        <TextArea rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={20000} placeholder={t('jobs.interviewNotes')} />
      </label>
      {error && <p className="error is-wide">{t('jobs.saveFailed', { message: error.message })}</p>}
      <div className="inbox-actions is-wide">
        <button type="submit" className="inbox-btn" disabled={busy}>{t('common.save')}</button>
        {interview && (
          <button type="button" className="inbox-btn danger" disabled={busy} onClick={() => remove.mutate(interview.id)}>{t('common.remove')}</button>
        )}
      </div>
    </form>
  )
}
