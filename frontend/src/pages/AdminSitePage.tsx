import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../i18n/admin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../api/admin'
import { discardSiteDraft, getSiteDraft, listSiteVersions, publishSite, restoreSiteVersion, saveSiteDraft } from '../api/adminSite'
import type { SiteDraft } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { shownText, withText } from '../components/admin/siteTexts'
import { clock } from '../components/admin/statsView'
import { TextArea, TextInput } from '../components/form/TextInput'
import { FEATURES, readFeatures } from '../site/features'
import { applySite } from '../site/site'
import './AdminProjectsPage.css'
import './AdminSitePage.css'

const DRAFT_KEY = ['admin-site']
const VERSIONS_KEY = ['admin-site-versions']
const MAX_TEXT = 1000

type Done = 'saved' | 'publishedNow' | 'discarded' | 'restored'

interface Change {
  run: () => Promise<SiteDraft>
  done: Done
}

/** Startsidans inställningar: ett utkast som sparas, förhandsvisas och publiceras, och versionerna som varit ute. */
export default function AdminSitePage() {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  // Hämtas bara när sidan öppnas. En hämtning i bakgrunden skulle byta version under det man skriver,
  // och då kan en annan fliks ändringar skrivas över utan 409.
  const draft = useQuery({
    queryKey: DRAFT_KEY,
    queryFn: getSiteDraft,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  const change = useMutation({
    mutationFn: ({ run }: Change) => run(),
    onSuccess: (next, { done }) => {
      queryClient.setQueryData(DRAFT_KEY, next)
      if (done !== 'publishedNow') return
      // Startsidan ska visa det nya även om man går dit utan att ladda om.
      applySite(next.settings)
      void queryClient.invalidateQueries({ queryKey: VERSIONS_KEY })
    },
  })

  const reload = () => {
    change.reset()
    void queryClient.resetQueries({ queryKey: DRAFT_KEY })
    void queryClient.invalidateQueries({ queryKey: VERSIONS_KEY })
  }

  const conflict = change.error instanceof AdminApiError && change.error.status === 409

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('site.title')}</h1>
        </div>
      </div>

      {draft.error && <AdminError error={draft.error} what={t('errors.what.site')} />}
      {draft.isPending && <p className="muted">{t('site.loading')}</p>}
      {change.error && (
        <div className="af-inline" role="alert">
          <span className="error">{conflict ? t('site.conflict') : t('site.failed', { message: change.error.message })}</span>
          {conflict && <button type="button" className="inbox-btn" onClick={reload}>{t('edit.reload')}</button>}
        </div>
      )}
      {change.isSuccess && <p className="muted" role="status">{t(`site.${change.variables.done}`)}</p>}

      {draft.data && (
        // Ny version ger ett nytt formulär med de senaste värdena.
        <SiteForm key={draft.data.version} draft={draft.data} busy={change.isPending} onChange={change.mutate} />
      )}
    </div>
  )
}

interface SiteFormProps {
  draft: SiteDraft
  busy: boolean
  onChange: (change: Change) => void
}

function SiteForm({ draft, busy, onChange }: SiteFormProps) {
  const { t } = useTranslation('admin')
  const saved = shownText(draft.settings, 'hero.title')
  const [title, setTitle] = useState(saved)
  const savedFeatures = readFeatures(draft.settings.features)
  const [features, setFeatures] = useState(savedFeatures)
  const [comment, setComment] = useState('')
  const { version, hasDraft } = draft
  const dirty = title.sv !== saved.sv || title.en !== saved.en || FEATURES.some((name) => features[name] !== savedFeatures[name])
  const canPublish = hasDraft && !dirty && !busy

  function submit(e: FormEvent) {
    e.preventDefault()
    const settings = { ...withText(draft.settings, 'hero.title', title), features }
    onChange({ run: () => saveSiteDraft(settings, version), done: 'saved' })
  }

  function discard() {
    if (!window.confirm(t('site.confirmDiscard'))) return
    if (hasDraft) onChange({ run: () => discardSiteDraft(version), done: 'discarded' })
    else {
      setTitle(saved)
      setFeatures(savedFeatures)
    }
  }

  function restore(id: number) {
    if ((hasDraft || dirty) && !window.confirm(t('site.confirmRestore'))) return
    onChange({ run: () => restoreSiteVersion(id, version), done: 'restored' })
  }

  return (
    <>
      <form className="af" onSubmit={submit}>
        <section className="admin-card af-fields">
          <h2>{t('site.heroTitle')}</h2>
          <div className="site-languages">
            <label className="af-field">
              <span className="af-label">{t('site.sv')}</span>
              <TextArea lang="sv" rows={4} maxLength={MAX_TEXT} value={title.sv} onChange={(e) => setTitle({ ...title, sv: e.target.value })} />
            </label>
            <label className="af-field">
              <span className="af-label">{t('site.en')}</span>
              <TextArea lang="en" rows={4} maxLength={MAX_TEXT} value={title.en} onChange={(e) => setTitle({ ...title, en: e.target.value })} />
            </label>
          </div>
          <span className="af-hint">{t('site.standardHint')}</span>
        </section>

        <section className="admin-card af-fields">
          <h2 id="site-features">{t('site.featuresTitle')}</h2>
          <div className="site-features" role="group" aria-labelledby="site-features" aria-describedby="site-features-hint">
            {FEATURES.map((name) => (
              <label key={name} className="af-check">
                <input type="checkbox" role="switch" checked={features[name]} onChange={(e) => setFeatures({ ...features, [name]: e.target.checked })} />
                {t(`site.features.${name}`)}
              </label>
            ))}
          </div>
          <span className="af-hint" id="site-features-hint">{t('site.featuresHint')}</span>
        </section>

        <section className="admin-card af-fields">
          <p className="muted">
            {dirty ? t('site.unsaved') : hasDraft ? t('site.draft', { when: draft.updatedAt ? clock(draft.updatedAt) : '' }) : t('site.published')}
          </p>
          <label className="af-field">
            <span className="af-label">{t('site.comment')}</span>
            <TextInput maxLength={200} value={comment} disabled={!canPublish} onChange={(e) => setComment(e.target.value)} />
          </label>
          <div className="af-submit">
            <button type="submit" className="btn primary" disabled={!dirty || busy}>{t('site.save')}</button>
            <button type="button" className="btn ghost" disabled={dirty} onClick={() => window.open('/?preview=1', '_blank', 'noopener')}>
              {t('site.preview')}
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={!canPublish}
              onClick={() => onChange({ run: () => publishSite(version, comment), done: 'publishedNow' })}
            >
              {t('site.publish')}
            </button>
            <button type="button" className="btn ghost" disabled={busy || (!hasDraft && !dirty)} onClick={discard}>{t('site.discard')}</button>
          </div>
        </section>
      </form>
      <Versions busy={busy} onRestore={restore} />
    </>
  )
}

function Versions({ busy, onRestore }: { busy: boolean; onRestore: (id: number) => void }) {
  const { t } = useTranslation('admin')
  const { data, error } = useQuery({ queryKey: VERSIONS_KEY, queryFn: listSiteVersions, retry: false, staleTime: 0 })
  return (
    <section className="admin-card">
      <h2>{t('site.versions')}</h2>
      {error && <AdminError error={error} what={t('errors.what.versions')} />}
      {!data && !error && <p className="muted">{t('stats.fetching')}</p>}
      {data?.length === 0 && <p className="muted">{t('site.noVersions')}</p>}
      <ul className="site-versions">
        {data?.map((v, i) => (
          <li key={v.id}>
            <span className="site-version">
              <strong>{t('site.version', { id: v.id })}{i === 0 && <span className="site-current"> · {t('site.current')}</span>}</strong>
              <span className="muted">
                <time dateTime={v.publishedAt}>{clock(v.publishedAt)}</time>
                {v.comment && ` · ${v.comment}`}
              </span>
            </span>
            <button type="button" className="inbox-btn" disabled={busy} aria-label={t('site.restoreLabel', { id: v.id })} onClick={() => onRestore(v.id)}>
              {t('site.restore')}
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
