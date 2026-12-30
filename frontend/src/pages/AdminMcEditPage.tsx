import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { getAdminMotorcycle } from '../api/adminMotorcycles'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import MotorcycleFields from '../components/admin/mc/MotorcycleFields'
import MotorcycleMedia from '../components/admin/mc/MotorcycleMedia'
import '../i18n/admin'
import '../i18n/adminMc'
import './AdminProjectsPage.css'
import '../components/admin/mc/mc.css'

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
  const justCreated = (useLocation().state as { created?: boolean } | null)?.created === true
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
      {justCreated && <p role="status">{t('edit.created')}</p>}
      <MotorcycleFields key={reloads} bike={data} onReload={reload} />
      <MotorcycleMedia bike={data} />
    </>
  )
}
