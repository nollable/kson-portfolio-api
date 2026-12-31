import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../../../../api/admin'
import { createLogEntry, updateLogEntry } from '../../../../api/adminMotorcycleMedia'
import type { AdminMotorcycle, LogCategory, LogEntry } from '../../../../api/types'
import { isChanged, useReportChanges, useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import { TextArea, TextInput } from '../../../form/TextInput'
import { todayIso } from '../../../jobs/jobsView'
import EnglishFold from '../EnglishFold'
import { CATEGORIES, emptyLogForm, type LogForm, toLogForm, toLogInput } from './logForm'
import LogImages from './LogImages'

interface LogEntryFormProps {
  bike: AdminMotorcycle
  /** Saknas för ett nytt inlägg. */
  entry?: LogEntry
  /** Om något är ändrat som inte är sparat. */
  onChanged: (changed: boolean) => void
  onSaved: () => void
  onCancel: () => void
  /** Hämtar inlägget igen och börjar om med ett nytt formulär. */
  onReload: () => void
}

interface Problem {
  field: string | null
  message: string
  versionConflict?: boolean
}

/** Formuläret för ett inlägg i byggloggen. */
export default function LogEntryForm({ bike, entry, onChanged, onSaved, onCancel, onReload }: LogEntryFormProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const queryClient = useQueryClient()
  // Versionen hör ihop med värdena i fälten, även om hojen hämtas igen under tiden.
  const [initial] = useState(() => ({ form: entry ? toLogForm(entry) : emptyLogForm(todayIso()), version: entry?.version }))
  const [form, setForm] = useState(initial.form)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [uploading, setUploading] = useState(false)
  const changed = isChanged(initial.form, form)
  useUnsavedChanges(changed || uploading)
  useReportChanges(changed || uploading, onChanged)

  const set = <K extends keyof LogForm>(key: K, value: LogForm[K]) => setForm((f) => ({ ...f, [key]: value }))

  const save = useMutation({
    mutationFn: () => {
      const input = toLogInput(form, bike.images, initial.version)
      return entry ? updateLogEntry(bike.slug, entry.id, input) : createLogEntry(bike.slug, input)
    },
    onMutate: () => setProblem(null),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      onSaved()
    },
    onError: (e: Error) => {
      if (entry && e instanceof AdminApiError && e.status === 409) {
        setProblem({ field: null, message: t('log.changedElsewhere'), versionConflict: true })
      } else {
        setProblem({ field: e instanceof AdminApiError ? e.field : null, message: e.message })
      }
    },
  })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate()
  }

  const errorFor = (field: keyof LogForm) =>
    problem?.field === field ? <span className="af-error">{problem.message}</span> : null
  const fieldClass = (field: keyof LogForm) => (problem?.field === field ? 'af-field has-error' : 'af-field')
  const field = (name: keyof LogForm, label: string, control: ReactNode, hint?: string) => (
    <label className={fieldClass(name)}>
      <span className="af-label">{label}</span>
      {control}
      {hint && <span className="af-hint">{hint}</span>}
      {errorFor(name)}
    </label>
  )

  return (
    <form className="af log-form" onSubmit={onSubmit} aria-label={t(entry ? 'log.editTitle' : 'log.newTitle')}>
      <fieldset className="af log-fields" disabled={save.isPending}>
        <div className="log-when">
          {field('date', t('log.date'),
            <input type="date" required value={form.date} onChange={(e) => set('date', e.target.value)} />, t('log.dateHint'))}
          {field('category', t('log.category'), (
            <select value={form.category} onChange={(e) => set('category', e.target.value as LogCategory)}>
              {CATEGORIES.map((category) => <option key={category} value={category}>{t(`mc:bike.category.${category}`)}</option>)}
            </select>
          ))}
        </div>
        {/* Knappen som öppnade formuläret är borta, så fokus flyttas hit. */}
        {field('title', t('log.entryTitle'),
          <TextInput autoFocus required maxLength={120} value={form.title} onChange={(e) => set('title', e.target.value)} />)}
        {field('body', t('log.body'),
          <TextArea rows={6} maxLength={5000} value={form.body} onChange={(e) => set('body', e.target.value)} />, t('log.bodyHint'))}
        <LogImages bike={bike} images={form.images} error={errorFor('images')} onChange={setForm} onUploading={setUploading} />
        <EnglishFold filled={form.titleEn !== '' || form.bodyEn !== ''} hasError={problem?.field === 'titleEn' || problem?.field === 'bodyEn'}>
          {field('titleEn', t('log.entryTitleEn'),
            <TextInput lang="en" maxLength={120} value={form.titleEn} onChange={(e) => set('titleEn', e.target.value)} />, t('admin:edit.enHint'))}
          {field('bodyEn', t('log.bodyEn'),
            <TextArea lang="en" rows={6} maxLength={5000} value={form.bodyEn} onChange={(e) => set('bodyEn', e.target.value)} />, t('admin:edit.enHint'))}
        </EnglishFold>
      </fieldset>

      {problem && (
        <div className="error af-problem" role="alert">
          {problem.field ? t('admin:edit.checkRed') : problem.message}
          {problem.versionConflict && (
            <>
              {' '}
              <button type="button" className="ap-btn" onClick={onReload}>{t('admin:edit.reload')}</button>
            </>
          )}
        </div>
      )}
      <div className="af-inline mc-save">
        <button type="submit" className="ap-btn primary" disabled={save.isPending || uploading}>
          {t(save.isPending ? 'admin:edit.saving' : 'log.save')}
        </button>
        <button type="button" className="ap-btn" disabled={save.isPending} onClick={onCancel}>{t('admin:common.cancel')}</button>
      </div>
    </form>
  )
}
