import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { listAdminMotorcycles } from '../api/adminMotorcycles'
import { addEngineRecording, listEngineRecordings } from '../api/engineRecordings'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { suggestTimes, suggestVolume } from '../components/admin/mc/sound/analyse'
import FileButton from '../components/admin/mc/sound/FileButton'
import { readSound } from '../components/admin/mc/sound/readSound'
import SoundCard from '../components/admin/mc/sound/SoundCard'
import { nameOf, usedBy } from '../components/admin/mc/sound/soundForm'
import '../i18n/admin'
import '../i18n/adminMc'
import './AdminProjectsPage.css'
import '../components/admin/mc/mc.css'
import '../components/admin/mc/sound/sound.css'

/** Biblioteket med inspelade motorljud. Vilken hoj som har vilket väljs på hojens egen sida. */
export default function AdminMcSoundsPage() {
  const { t } = useTranslation('adminMc')
  const queryClient = useQueryClient()
  const { data, error, isPending } = useQuery({ queryKey: ['admin-engine-recordings'], queryFn: listEngineRecordings, retry: false })
  const bikes = useQuery({ queryKey: ['admin-motorcycles'], queryFn: listAdminMotorcycles, retry: false }).data ?? []
  /** Ljudet som redigeras. */
  const [open, setOpen] = useState<string | null>(null)

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const buffer = await readSound(file)
      const samples = buffer.getChannelData(0)
      const times = suggestTimes(samples, buffer.sampleRate)
      return addEngineRecording(file, nameOf(file), times, suggestVolume(samples, buffer.sampleRate, times))
    },
    onSuccess: async (added) => {
      await queryClient.invalidateQueries()
      setOpen(added.id)
    },
  })

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('sounds.title')}</h1>
        </div>
        <div className="mc-head-actions">
          <Link viewTransition className="btn ghost" to="/admin/mc">{t('edit.all')}</Link>
          <FileButton label={t('sounds.add')} busy={upload.isPending} disabled={upload.isPending} className="btn primary"
            onFile={upload.mutate} />
        </div>
      </div>
      <p className="muted">{t('sounds.hint')}</p>

      {error && <AdminError error={error} what={t('sounds.fetchAll')} />}
      {upload.error && <p className="error" role="alert">{t('sounds.uploadFailed', { message: upload.error.message })}</p>}
      {isPending && <p className="muted">{t('sounds.loading')}</p>}
      {data?.length === 0 && <p className="muted">{t('sounds.empty')}</p>}
      {data && data.length > 0 && (
        <ul className="sound-list">
          {data.map((recording) => (
            <SoundCard key={recording.id} recording={recording} bikes={usedBy(bikes, recording.id)} open={open === recording.id}
              onToggle={() => setOpen(open === recording.id ? null : recording.id)} />
          ))}
        </ul>
      )}
    </div>
  )
}
