import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import '../../i18n/admin'
import { saveTrackedLink } from '../../api/admin'
import { createJob, type Job } from '../../api/jobs'
import type { TrackedLink } from '../../api/types'
import { linkUrl, shortDay } from '../admin/statsView'
import { isChanged, useReportChanges, useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import { EMPTY_JOB, SOURCES, freeLinkCode, guessSource, sameCompany, todayIso } from './jobsView'
import { JOBS_KEY } from './useJobs'
import { TextInput } from '../form/TextInput'
import { ask } from '../../hooks/ask'

const emptyDraft = () => ({ company: '', role: '', url: '', source: '', appliedOn: todayIso(), link: false })

interface QuickAddProps {
  jobs: Job[]
  links: TrackedLink[]
  /** Om något är ifyllt som inte är sparat. */
  onChanged: (changed: boolean) => void
}

/** Det korta formuläret. Allt annat fylls i på ansökans egen sida. */
export default function QuickAdd({ jobs, links, onChanged }: QuickAddProps) {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const [draft, setDraft] = useState(emptyDraft)
  const [blank, setBlank] = useState(draft)
  const changed = isChanged(blank, draft)
  useUnsavedChanges(changed)
  useReportChanges(changed, onChanged)
  const [copied, setCopied] = useState(false)
  const set = (values: Partial<ReturnType<typeof emptyDraft>>) => setDraft((d) => ({ ...d, ...values }))

  const before = sameCompany(jobs, draft.company)
  const code = draft.link ? freeLinkCode(draft.company, draft.role, links.map((l) => l.code)) : ''

  const save = useMutation({
    mutationFn: async () => {
      const file = await createJob({
        ...EMPTY_JOB, company: draft.company, role: draft.role || null, url: draft.url.trim() || null,
        source: draft.source || null, appliedOn: draft.appliedOn, linkCode: code || null,
      })
      // Länken efter ansökan: misslyckas ansökan ska det inte ligga kvar en länk utan den.
      if (!code) return { file, linkFailed: false }
      try {
        await saveTrackedLink(code, {
          company: draft.company.trim().slice(0, 100), role: draft.role.trim().slice(0, 100) || null, sentOn: draft.appliedOn,
        })
        return { file, linkFailed: false }
      } catch {
        // Ansökan är sparad. Ett fel här hade fått en att skicka formuläret igen och få den två gånger.
        return { file, linkFailed: true }
      }
    },
    onSuccess: () => {
      const next = emptyDraft()
      setBlank(next)
      setDraft(next)
      setCopied(false)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: JOBS_KEY })
      void queryClient.invalidateQueries({ queryKey: ['admin-links'] })
    },
  })
  const saved = save.data?.file.job

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate()
  }

  async function copy(savedCode: string) {
    try {
      await navigator.clipboard.writeText(linkUrl(savedCode))
      setCopied(true)
    } catch {
      void ask({ message: t('links.copyPrompt'), value: linkUrl(savedCode), yes: t('common.close') })
    }
  }

  return (
    <form className="admin-card af job-quick" onSubmit={submit}>
      <label className="af-field">
        <span className="af-label">{t('jobs.field.company')}</span>
        <TextInput value={draft.company} onChange={(e) => set({ company: e.target.value })} maxLength={150} required autoFocus />
      </label>
      <label className="af-field">
        <span className="af-label">{t('jobs.field.role')}</span>
        <TextInput value={draft.role} onChange={(e) => set({ role: e.target.value })} maxLength={200} />
      </label>
      <label className="af-field">
        <span className="af-label">{t('jobs.field.url')}</span>
        <TextInput
          type="url"
          value={draft.url}
          maxLength={2000}
          placeholder="https://"
          onChange={(e) => set({ url: e.target.value, source: draft.source || guessSource(e.target.value) || '' })}
        />
      </label>
      <label className="af-field">
        <span className="af-label">{t('jobs.field.source')}</span>
        <TextInput list="job-sources" value={draft.source} onChange={(e) => set({ source: e.target.value })} maxLength={100} />
      </label>
      <datalist id="job-sources">{SOURCES.map((s) => <option key={s} value={s} />)}</datalist>
      <label className="af-field">
        <span className="af-label">{t('jobs.field.appliedOn')}</span>
        <input type="date" value={draft.appliedOn} onChange={(e) => set({ appliedOn: e.target.value })} required />
      </label>
      <label className="job-check">
        <input type="checkbox" checked={draft.link} onChange={(e) => set({ link: e.target.checked })} />
        <span>{t('jobs.makeLink')}{code && <code>{linkUrl(code)}</code>}</span>
      </label>

      <div className="job-quick-foot">
        {before.length > 0 && (
          <p className="job-warn">
            {t('jobs.appliedBefore', { count: before.length })}{' '}
            {before.slice(0, 3).map((j) => `${j.role ?? '–'} (${shortDay(j.appliedOn)}, ${t(`jobs.status.${j.status}`)})`).join(', ')}
          </p>
        )}
        {save.error && <p className="error">{t('jobs.saveFailed', { message: save.error.message })}</p>}
        {saved && !draft.company && (
          <p className="job-saved" role="status">
            {t('jobs.saved')} <Link viewTransition to={`/admin/jobs/${saved.id}`}>{saved.company}</Link>
            {save.data?.linkFailed && <span className="job-warn">{t('jobs.linkFailed')}</span>}
            {saved.linkCode && !save.data?.linkFailed && (
              <button type="button" className="inbox-btn" onClick={() => void copy(saved.linkCode!)}>
                {copied ? t('links.copied') : t('jobs.copyLink')}
              </button>
            )}
          </p>
        )}
        <button type="submit" className="btn primary" disabled={save.isPending || !draft.company.trim()}>
          {save.isPending ? t('edit.saving') : t('jobs.add')}
        </button>
      </div>
    </form>
  )
}
