import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { getAdminMotorcycle } from '../api/adminMotorcycles'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import MotorcycleFields from '../components/admin/mc/MotorcycleFields'
import GalleryEditor from '../components/admin/mc/gallery/GalleryEditor'
import LogEditor from '../components/admin/mc/log/LogEditor'
import SpriteEditor from '../components/admin/mc/sprite/SpriteEditor'
import { nameWithYear, spriteUrl } from '../components/mc/garage/garageText'
import '../i18n/admin'
import '../i18n/adminMc'
import '../i18n/mc'
import './AdminProjectsPage.css'
import '../components/admin/mc/mc.css'

const TABS = ['about', 'log', 'gallery', 'sprite'] as const

/** /admin/mc/new skapar, /admin/mc/:slug ändrar. */
export default function AdminMcEditPage() {
  const { t } = useTranslation('adminMc')
  const { slug } = useParams()
  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{slug ? t('edit.editTitle') : t('edit.newTitle')}</h1>
        </div>
        <Link viewTransition className="btn ghost" to="/admin/mc">{t('edit.all')}</Link>
      </div>
      {slug ? <EditExisting key={slug} slug={slug} /> : (
        <>
          <MotorcycleFields />
          <p className="muted">{t('edit.mediaLater')}</p>
        </>
      )}
    </div>
  )
}

function EditExisting({ slug }: { slug: string }) {
  const { t } = useTranslation('adminMc')
  const state = useLocation().state as { created?: boolean; newLog?: boolean } | null
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((name) => name === params.get('tab')) ?? 'about'
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['admin-motorcycle', slug],
    queryFn: () => getAdminMotorcycle(slug),
    retry: false,
    // Ett sparat svar kan ha en gammal version, och då skulle det bli 409 direkt.
    gcTime: 0,
  })
  // Formuläret behåller det man skriver när hojen hämtas igen. Bara "Ladda om" ger ett nytt.
  const [reloads, setReloads] = useState(0)
  const reload = async () => {
    if ((await refetch()).isSuccess) setReloads((n) => n + 1)
  }

  if (isPending) return <p className="muted">{t('edit.loading')}</p>
  if (!data) return error && <AdminError error={error} what={t('edit.fetchOne')} />
  return (
    <>
      <div className="mc-edit-head">
        <img src={spriteUrl(data)} alt="" width={120} height={64} />
        <strong>{nameWithYear(data)}</strong>
        {data.hidden
          ? <span className="badge draft">{t('list.hidden')}</span>
          : <Link viewTransition className="ap-btn" to={`/mc/${slug}`}>{t('edit.view')}</Link>}
      </div>
      <div className="mc-tabs" role="group" aria-label={t('edit.tabs')}>
        {TABS.map((name) => (
          <button key={name} type="button" aria-pressed={name === tab}
            onClick={() => setParams(name === 'about' ? {} : { tab: name }, { replace: true, preventScrollReset: true })}>
            {t(`edit.tab.${name}`)}
            {name === 'log' && <span className="mc-count">{data.log.length}</span>}
            {name === 'gallery' && <span className="mc-count">{data.images.length}</span>}
          </button>
        ))}
      </div>
      {state?.created && <p role="status">{t('edit.created')}</p>}
      {/* Alla delar finns kvar när man byter flik, så det man har börjat skriva försvinner inte. */}
      <div hidden={tab !== 'about'}><MotorcycleFields key={reloads} bike={data} onReload={reload} /></div>
      <div hidden={tab !== 'log'}><LogEditor bike={data} startNew={state?.newLog === true} /></div>
      <div hidden={tab !== 'gallery'}><GalleryEditor bike={data} /></div>
      <div hidden={tab !== 'sprite'}><SpriteEditor bike={data} /></div>
    </>
  )
}
