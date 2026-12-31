import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateLogEntry } from '../../../../api/adminMotorcycleMedia'
import type { AdminMotorcycle, LogEntry } from '../../../../api/types'
import { logDate } from '../../../mc/bike/bikeText'
import { toLogForm, toLogInput } from './logForm'

interface LogDateProps {
  bike: AdminMotorcycle
  entry: LogEntry
  onSaved: () => void
}

/** Datumet i listan. Det går att rätta direkt, utan att öppna hela inlägget. */
export default function LogDate({ bike, entry, onSaved }: LogDateProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const queryClient = useQueryClient()
  /** Det nya datumet, eller null när det inte ändras. */
  const [date, setDate] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: (next: string) =>
      updateLogEntry(bike.slug, entry.id, toLogInput({ ...toLogForm(entry), date: next }, bike.images, entry.version)),
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      setDate(null)
      onSaved()
    },
  })
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (date) save.mutate(date)
  }

  if (date === null) {
    return (
      <button type="button" className="log-date" title={t('log.changeDate')}
        aria-label={t('log.changeDateOf', { title: entry.title, date: logDate(entry.date) })}
        onClick={() => {
          save.reset()
          setDate(entry.date)
        }}>
        {logDate(entry.date)} <span aria-hidden="true">{'\u270E'}</span>
      </button>
    )
  }
  return (
    <form className="af log-date-form" aria-label={t('log.changeDate')} onSubmit={onSubmit}>
      <input type="date" required autoFocus aria-label={t('log.date')} value={date} onChange={(e) => setDate(e.target.value)} />
      <button type="submit" className="ap-btn primary" disabled={save.isPending || !date}>
        {t(save.isPending ? 'admin:edit.saving' : 'admin:common.save')}
      </button>
      <button type="button" className="ap-btn" disabled={save.isPending} onClick={() => setDate(null)}>{t('admin:common.cancel')}</button>
      {save.error && <span className="af-error" role="alert">{t('log.dateFailed', { message: save.error.message })}</span>}
    </form>
  )
}
