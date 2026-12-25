import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import '../../i18n/admin'
import { JOB_SHEET_URL, importJobs } from '../../api/jobs'
import { JOBS_KEY } from './useJobs'

/** Excel in och ut. Resultatet av en import får en egen rad under knapparna. */
export default function JobSheet() {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const load = useMutation({
    mutationFn: importJobs,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: JOBS_KEY }),
  })
  const result = load.data
  return (
    <>
      <div className="job-sheet">
        <label className="ap-btn ap-upload" aria-busy={load.isPending}>
          {load.isPending ? t('jobs.importing') : t('jobs.import')}
          <input
            ref={input}
            type="file"
            className="ap-file"
            accept=".xlsx"
            disabled={load.isPending}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) load.mutate(file)
              // Annars händer inget om man väljer samma fil igen.
              if (input.current) input.current.value = ''
            }}
          />
        </label>
        <a className="ap-btn" href={JOB_SHEET_URL} download>{t('jobs.export')}</a>
      </div>
      {load.error && <p className="error job-import">{t('jobs.importFailed', { message: load.error.message })}</p>}
      {result && (
        <div className="job-import" role="status">
          <p>{t('jobs.imported', { imported: result.imported, skipped: result.skipped })}</p>
          {result.notes.length > 0 && <ul>{result.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
        </div>
      )}
    </>
  )
}
