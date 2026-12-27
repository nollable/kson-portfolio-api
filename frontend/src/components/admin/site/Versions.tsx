import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteSiteVersion, listSiteVersions, updateSiteVersion } from '../../../api/adminSite'
import type { SiteVersion } from '../../../api/types'
import { ask } from '../../../hooks/ask'
import { TextInput } from '../../form/TextInput'
import AdminError from '../AdminError'
import { clock } from '../statsView'
import FoldCard from './FoldCard'
import { VERSIONS_KEY } from './versionsKey'

interface VersionsProps {
  /** Utkastet håller på att ändras, så det går inte att återställa just nu. */
  busy: boolean
  onRestore: (id: number) => void
}

/** Versionerna som varit ute. De går att namnge, återställa och ta bort, men inte den som visas nu. */
export default function Versions({ busy, onRestore }: VersionsProps) {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const { data, error } = useQuery({ queryKey: VERSIONS_KEY, queryFn: listSiteVersions, retry: false, staleTime: 0 })
  const [editing, setEditing] = useState<number | null>(null)
  const refresh = () => queryClient.invalidateQueries({ queryKey: VERSIONS_KEY })
  const save = useMutation({
    mutationFn: ({ id, name, comment }: VersionTexts) => updateSiteVersion(id, name, comment),
    onSuccess: async () => {
      await refresh()
      setEditing(null)
    },
  })
  const remove = useMutation({ mutationFn: deleteSiteVersion, onSettled: refresh })
  const failed = save.error ?? remove.error
  const pending = save.isPending || remove.isPending
  const latest = data?.[0]

  function edit(id: number | null) {
    save.reset()
    remove.reset()
    setEditing(id)
  }

  async function confirmRemove(v: SiteVersion) {
    const message = t('site.confirmDelete', { name: v.name ?? t('site.version', { id: v.id }) })
    if (!await ask({ message, yes: t('common.remove'), no: t('common.cancel'), danger: true })) return
    edit(null)
    remove.mutate(v.id)
  }

  return (
    <div className="site-cards">
      <FoldCard
        title={t('site.versions')}
        icon="versions"
        heading="h2"
        summary={latest && t('site.summary.latest', { id: latest.id, when: clock(latest.publishedAt) })}
      >
        {error && <AdminError error={error} what={t('errors.what.versions')} />}
        {!data && !error && <p className="muted">{t('stats.fetching')}</p>}
        {data?.length === 0 && <p className="muted">{t('site.noVersions')}</p>}
        {failed && <p className="error" role="alert">{t('site.failed', { message: failed.message })}</p>}
        <ul className="site-versions">
          {data?.map((v, i) => (
            <li key={v.id}>
              {editing === v.id ? (
                <VersionForm version={v} busy={pending} onSave={save.mutate} onCancel={() => edit(null)} />
              ) : (
                <>
                  <span className="site-version">
                    <strong>
                      {v.name ?? t('site.version', { id: v.id })}
                      {i === 0 && <span className="site-current"> · {t('site.current')}</span>}
                    </strong>
                    <span className="muted">
                      {v.name && `${t('site.version', { id: v.id })} · `}
                      <time dateTime={v.publishedAt}>{clock(v.publishedAt)}</time>
                      {v.comment && ` · ${v.comment}`}
                    </span>
                  </span>
                  <span className="site-version-actions">
                    <button type="button" className="inbox-btn" disabled={busy} aria-label={t('site.restoreLabel', { id: v.id })} onClick={() => onRestore(v.id)}>
                      {t('site.restore')}
                    </button>
                    <button type="button" className="inbox-btn" disabled={pending} aria-label={t('site.editLabel', { id: v.id })} onClick={() => edit(v.id)}>
                      {t('site.edit')}
                    </button>
                    {i > 0 && (
                      <button type="button" className="inbox-btn" disabled={pending} aria-label={t('site.deleteLabel', { id: v.id })} onClick={() => void confirmRemove(v)}>
                        {t('site.delete')}
                      </button>
                    )}
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      </FoldCard>
    </div>
  )
}

interface VersionTexts {
  id: number
  name: string
  comment: string
}

interface VersionFormProps {
  version: SiteVersion
  busy: boolean
  onSave: (texts: VersionTexts) => void
  onCancel: () => void
}

function VersionForm({ version, busy, onSave, onCancel }: VersionFormProps) {
  const { t } = useTranslation('admin')
  const [name, setName] = useState(version.name ?? '')
  const [comment, setComment] = useState(version.comment ?? '')

  function submit(e: FormEvent) {
    e.preventDefault()
    onSave({ id: version.id, name, comment })
  }

  return (
    <form className="site-version-form af" aria-label={t('site.editLabel', { id: version.id })} onSubmit={submit}>
      <label className="af-field">
        <span className="af-label">{t('site.versionName')}</span>
        <TextInput maxLength={60} value={name} autoFocus onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="af-field">
        <span className="af-label">{t('site.versionComment')}</span>
        <TextInput maxLength={200} value={comment} onChange={(e) => setComment(e.target.value)} />
      </label>
      <span className="site-version-actions">
        <button type="submit" className="inbox-btn" disabled={busy}>{t('site.saveVersion')}</button>
        <button type="button" className="inbox-btn" disabled={busy} onClick={onCancel}>{t('site.cancelEdit')}</button>
      </span>
    </form>
  )
}
