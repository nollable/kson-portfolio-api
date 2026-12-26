import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import '../../i18n/admin'
import { AdminApiError } from '../../api/admin'
import { type Job, type JobInput, WORK_MODES, type WorkMode, updateJob } from '../../api/jobs'
import type { TrackedLink } from '../../api/types'
import { isChanged, useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import LetterField from './LetterField'
import { SOURCES } from './jobsView'
import { useStoreJob } from './useJobs'
import { TextArea, TextInput } from '../form/TextInput'

type TextField = 'company' | 'role' | 'url' | 'source' | 'appliedOn' | 'location' | 'contactName' | 'contactEmail'
  | 'contactPhone' | 'salary' | 'cvVersion' | 'notes' | 'adText' | 'nextStep' | 'nextStepOn'

/** Allt om ansökan utom status och intervjuer. */
export default function JobForm({ job, links }: { job: Job; links: TrackedLink[] }) {
  const { t } = useTranslation('admin')
  const store = useStoreJob()
  const [form, setForm] = useState<JobInput>(job)
  const [tech, setTech] = useState(job.technologies.join(', '))
  // Fälten som de såg ut när de senast sparades. Det man skriver medan det sparas räknas som ändrat.
  const [saved, setSaved] = useState({ form, tech })
  const dirty = isChanged(saved, { form, tech })
  useUnsavedChanges(dirty)

  const save = useMutation({
    mutationFn: (sent: typeof saved) =>
      updateJob(job.id, { ...sent.form, technologies: sent.tech.split(',').map((s) => s.trim()).filter(Boolean) }),
    onSuccess: (file, sent) => {
      setSaved(sent)
      store(file)
    },
  })
  const badField = save.error instanceof AdminApiError ? save.error.field : null

  const set = (values: Partial<JobInput>) => setForm((f) => ({ ...f, ...values }))
  const text = (field: TextField) => ({
    value: form[field] ?? '',
    'aria-invalid': badField === field,
    onChange: (e: { target: { value: string } }) => set({ [field]: e.target.value || (field === 'company' || field === 'appliedOn' ? '' : null) }),
  })

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate({ form, tech })
  }

  return (
    <form className="af job-form" onSubmit={submit}>
      <fieldset className="admin-card">
        <legend>{t('jobs.part.job')}</legend>
        <Field label={t('jobs.field.company')}><TextInput {...text('company')} maxLength={150} required /></Field>
        <Field label={t('jobs.field.role')}><TextInput {...text('role')} maxLength={200} /></Field>
        <Field label={t('jobs.field.url')} wide><TextInput type="url" {...text('url')} maxLength={2000} /></Field>
        <Field label={t('jobs.field.appliedOn')}><input type="date" {...text('appliedOn')} required /></Field>
        <Field label={t('jobs.field.source')}><TextInput list="job-sources-all" {...text('source')} maxLength={100} /></Field>
        <datalist id="job-sources-all">{SOURCES.map((s) => <option key={s} value={s} />)}</datalist>
        <Field label={t('jobs.field.location')}><TextInput {...text('location')} maxLength={100} /></Field>
        <Field label={t('jobs.field.workMode')}>
          <select value={form.workMode ?? ''} onChange={(e) => set({ workMode: (e.target.value || null) as WorkMode | null })}>
            <option value="">–</option>
            {WORK_MODES.map((m) => <option key={m} value={m}>{t(`jobs.mode.${m}`)}</option>)}
          </select>
        </Field>
        <Field label={t('jobs.field.technologies')} wide>
          <TextInput value={tech} placeholder="Java, Spring Boot" onChange={(e) => setTech(e.target.value)} maxLength={500} />
        </Field>
        <Field label={t('jobs.field.rating')}>
          <select value={form.rating ?? ''} onChange={(e) => set({ rating: e.target.value ? Number(e.target.value) : null })}>
            <option value="">–</option>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
          </select>
        </Field>
      </fieldset>

      <fieldset className="admin-card">
        <legend>{t('jobs.part.contact')}</legend>
        <Field label={t('jobs.field.contactName')}><TextInput {...text('contactName')} maxLength={150} /></Field>
        <Field label={t('jobs.field.contactEmail')}><TextInput type="email" {...text('contactEmail')} maxLength={254} /></Field>
        <Field label={t('jobs.field.contactPhone')}><TextInput type="tel" {...text('contactPhone')} maxLength={50} /></Field>
        <Field label={t('jobs.field.salary')}><TextInput {...text('salary')} maxLength={100} /></Field>
        <Field label={t('jobs.field.cvVersion')}><TextInput {...text('cvVersion')} maxLength={150} /></Field>
        <Field label={t('jobs.field.linkCode')}>
          <select value={form.linkCode ?? ''} onChange={(e) => set({ linkCode: e.target.value || null })}>
            <option value="">{t('jobs.noLink')}</option>
            {/* En borttagen länk måste finnas kvar som val, annars visar listan fel. */}
            {form.linkCode && !links.some((l) => l.code === form.linkCode) && <option value={form.linkCode}>{form.linkCode}</option>}
            {links.map((l) => <option key={l.code} value={l.code}>{l.code}</option>)}
          </select>
        </Field>
      </fieldset>

      <fieldset className="admin-card">
        <legend>{t('jobs.part.next')}</legend>
        <Field label={t('jobs.field.nextStep')}><TextInput {...text('nextStep')} maxLength={200} placeholder={t('jobs.nextExample')} /></Field>
        <Field label={t('jobs.field.nextStepOn')}><input type="date" {...text('nextStepOn')} /></Field>
      </fieldset>

      <fieldset className="admin-card">
        <legend>{t('jobs.part.texts')}</legend>
        <Field label={t('jobs.field.notes')} wide><TextArea rows={5} {...text('notes')} maxLength={20000} /></Field>
        <Field label={t('jobs.field.adText')} wide hint={t('jobs.adHint')}><TextArea rows={8} {...text('adText')} maxLength={50000} /></Field>
      </fieldset>

      <LetterField job={form} onChange={(letter) => set({ letter })} />

      <div className="job-save">
        <button type="submit" className="btn primary" disabled={!dirty || save.isPending}>
          {save.isPending ? t('edit.saving') : t('edit.saveChanges')}
        </button>
        {save.error && <span className="error">{t('jobs.saveFailed', { message: save.error.message })}</span>}
        {save.isSuccess && !dirty && <span className="muted" role="status">{t('jobs.changesSaved')}</span>}
      </div>
    </form>
  )
}

function Field({ label, hint, wide = false, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={wide ? 'af-field is-wide' : 'af-field'}>
      <span className="af-label">{label}</span>
      {children}
      {hint && <span className="af-hint">{hint}</span>}
    </label>
  )
}
