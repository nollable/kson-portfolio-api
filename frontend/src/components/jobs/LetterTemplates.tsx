import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import '../../i18n/admin'
import { type LetterLanguage, type Letters, saveLetter } from '../../api/jobs'
import { leavesTab, useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import AdminError from '../admin/AdminError'
import { TextArea } from '../form/TextInput'
import { LETTERS_KEY, useLetters } from './useJobs'

/** De generella breven. De finns bara här i admin och är det man utgår från på varje ansökan. */
export default function LetterTemplates() {
  const { t } = useTranslation('admin')
  const letters = useLetters()
  return (
    <>
      <p className="muted">{t('jobs.letters.intro')}</p>
      {letters.error && <AdminError error={letters.error} what={t('errors.what.letters')} />}
      {letters.isPending && !letters.error && <p className="muted">{t('stats.fetching')}</p>}
      {letters.data && (
        <div className="job-letters">
          <Letter language="sv" saved={letters.data.sv} title={t('jobs.letters.sv')} example="{företag}, {tjänst}, {kontaktperson}" />
          <Letter language="en" saved={letters.data.en} title={t('jobs.letters.en')} example="{company}, {role}, {contact}" />
        </div>
      )}
    </>
  )
}

function Letter({ language, saved, title, example }: { language: LetterLanguage; saved: string; title: string; example: string }) {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const [text, setText] = useState(saved)
  const save = useMutation({
    mutationFn: () => saveLetter(language, text),
    onSuccess: (letters: Letters) => queryClient.setQueryData(LETTERS_KEY, letters),
  })
  const dirty = text.trim() !== saved.trim()
  useUnsavedChanges(dirty, leavesTab)

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate()
  }

  return (
    <form className="admin-card af" onSubmit={submit}>
      <label className="af-field">
        <span className="af-label">{title}</span>
        <TextArea lang={language} rows={20} maxLength={20000} value={text} onChange={(e) => setText(e.target.value)} />
        <span className="af-hint">{t('jobs.letters.hint', { example })}</span>
      </label>
      <div className="af-inline">
        <button type="submit" className="inbox-btn" disabled={!dirty || save.isPending}>
          {save.isPending ? t('edit.saving') : t('common.save')}
        </button>
        {save.error && <span className="error">{t('jobs.saveFailed', { message: save.error.message })}</span>}
        {save.isSuccess && !dirty && <span className="muted" role="status">{t('jobs.changesSaved')}</span>}
      </div>
    </form>
  )
}
