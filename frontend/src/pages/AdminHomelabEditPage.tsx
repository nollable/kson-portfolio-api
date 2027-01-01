import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { getAdminMachine } from '../api/adminMachines'
import AdminError from '../components/admin/AdminError'
import MachineForm from '../components/admin/homelab/MachineForm'
import { LIST_PATH } from '../components/admin/homelab/paths'
import '../i18n/admin'
import './AdminProjectsPage.css'
import './AdminHomelabPage.css'

/** /admin/homelab/new skapar, /admin/homelab/machine/:id ändrar. */
export default function AdminHomelabEditPage() {
  const { t } = useTranslation('admin')
  const { id } = useParams()
  return (
    <div className="container admin ahl">
      <div className="admin-head">
        <h1>{id ? t('homelab.editTitle') : t('homelab.add')}</h1>
        <Link viewTransition className="btn ghost" to={LIST_PATH}>{t('homelab.all')}</Link>
      </div>
      {id ? <EditExisting key={id} id={id} /> : <MachineForm />}
    </div>
  )
}

function EditExisting({ id }: { id: string }) {
  const { t } = useTranslation('admin')
  // Ingen hämtning i bakgrunden: versionen får inte bytas under det man skriver.
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['admin-machine', id], queryFn: () => getAdminMachine(id), retry: false, gcTime: 0, staleTime: Infinity,
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  })
  const [reloads, setReloads] = useState(0)
  const reload = async () => {
    if ((await refetch()).isSuccess) setReloads((n) => n + 1)
  }

  if (isPending) return <p className="muted">{t('homelab.list.loading')}</p>
  if (!data) return error && <AdminError error={error} what={t('homelab.what.machine')} />
  return <MachineForm key={reloads} machine={data} onReload={() => void reload()} />
}
