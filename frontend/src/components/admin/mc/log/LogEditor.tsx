import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteLogEntry } from '../../../../api/adminMotorcycleMedia'
import { getAdminMotorcycle } from '../../../../api/adminMotorcycles'
import type { AdminMotorcycle, LogEntry } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { useCloseGuard } from '../../../../hooks/useUnsavedChanges'
import { local } from '../../../mc/bike/bikeText'
import LogDate from './LogDate'
import LogEntryForm from './LogEntryForm'
import './log.css'

interface LogEditorProps {
  bike: AdminMotorcycle
  /** Ett nytt inlägg är öppet från början. */
  startNew?: boolean
}

/** Byggloggen. Ett inlägg i taget är öppet, och det sparas för sig. */
export default function LogEditor({ bike, startNew = false }: LogEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const queryClient = useQueryClient()
  const id = useId()
  /** null när inget är öppet, 'new' för ett nytt, annars inlägget som det såg ut när det öppnades. */
  const [open, setOpen] = useState<LogEntry | 'new' | null>(startNew ? 'new' : null)
  const openId = typeof open === 'object' ? open?.id : open
  const [reloads, setReloads] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [news, setNews] = useState('')
  const { onChanged, mayClose } = useCloseGuard()

  const buttonId = (entry: string) => `${id}-${entry}`
  const show = async (next: LogEntry | 'new') => {
    if (!(await mayClose())) return
    setNews('')
    setOpen(next)
  }
  const close = () => {
    const closed = openId
    setOpen(null)
    // Formuläret försvinner, så fokus går tillbaka till knappen som öppnade det.
    if (closed) window.setTimeout(() => document.getElementById(buttonId(closed))?.focus({ preventScroll: true }), 50)
  }
  const cancel = async () => {
    if (await mayClose()) close()
  }
  const reload = async (id: string) => {
    setError(null)
    try {
      const fresh = await queryClient.fetchQuery({
        queryKey: ['admin-motorcycle', bike.slug], queryFn: () => getAdminMotorcycle(bike.slug),
        // Annars duger svaret som redan finns i minnet, och det är det gamla.
        staleTime: 0,
      })
      // Är inlägget borttaget finns inget att ändra längre.
      setOpen(fresh.log.find((entry) => entry.id === id) ?? null)
      setReloads((n) => n + 1)
    } catch (e) {
      setError(t('log.reloadFailed', { message: e instanceof Error ? e.message : String(e) }))
    }
  }

  const remove = useMutation({
    mutationFn: (entry: LogEntry) => deleteLogEntry(bike.slug, entry.id),
    onMutate: () => setError(null),
    onSuccess: () => setNews(t('log.deleted')),
    onError: (e: Error) => setError(t('log.deleteFailed', { message: e.message })),
    onSettled: () => queryClient.invalidateQueries(),
  })
  const askToDelete = async (entry: LogEntry) => {
    const yes = await ask({
      message: t('log.confirm', { title: entry.title }),
      yes: t('admin:projects.yesDelete'), no: t('admin:common.cancel'), danger: true,
    })
    if (yes) remove.mutate(entry)
  }

  const form = (entry?: LogEntry) => (
    <LogEntryForm key={`${entry?.id ?? 'new'}-${reloads}`} bike={bike} entry={entry} onChanged={onChanged}
      onSaved={() => {
        setNews(t('log.saved'))
        close()
      }}
      onCancel={() => void cancel()} onReload={() => entry && void reload(entry.id)} />
  )

  return (
    <section id="log" className="admin-card af mc-media" aria-labelledby="log-title">
      <div>
        <h2 id="log-title">{t('log.title')}</h2>
        <span className="af-hint">{t('log.hint')}</span>
      </div>
      <div className="af-inline">
        {open !== 'new' && (
          <button type="button" id={buttonId('new')} className="ap-btn primary" onClick={() => void show('new')}>{t('log.add')}</button>
        )}
        <span role="status">{news}</span>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {open === 'new' && form()}
      {bike.log.length === 0 && open !== 'new' && <p className="muted">{t('log.empty')}</p>}
      {bike.log.length > 0 && (
        <ul className="ap-list">
          {bike.log.map((entry) => (
            <li key={entry.id} className="ap-row log-row">
              {open !== 'new' && open?.id === entry.id ? form(open) : (
                <>
                  <div className="ap-info">
                    <div className="ap-title">{local(entry.title, entry.titleEn)}</div>
                    <div className="ap-meta log-meta">
                      <LogDate bike={bike} entry={entry} onSaved={() => setNews(t('log.dateSaved'))} />
                      <span>
                        {[
                          t(`mc:bike.category.${entry.category}`),
                          entry.images.length > 0 && t('log.imageCount', { count: entry.images.length }),
                        ].filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    {entry.images.some((used) => used.thumbnail) && (
                      <div className="log-thumbs">
                        {entry.images.filter((used) => used.thumbnail).map(({ image }) => (
                          <img key={image.id} src={image.imageUrl} alt="" width={image.width} height={image.height} loading="lazy" />
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="ap-actions">
                    <button type="button" id={buttonId(entry.id)} className="ap-btn" disabled={remove.isPending}
                      aria-label={t('log.edit', { title: entry.title })} onClick={() => void show(entry)}>
                      {t('admin:common.edit')}
                    </button>
                    <button type="button" className="ap-btn danger" disabled={remove.isPending}
                      aria-label={t('log.remove', { title: entry.title })} onClick={() => void askToDelete(entry)}>
                      {t('admin:common.remove')}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
