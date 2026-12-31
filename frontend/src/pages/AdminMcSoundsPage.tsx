import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMutation, useQuery } from '@tanstack/react-query'
import { listAdminMotorcycles } from '../api/adminMotorcycles'
import { listSounds } from '../api/sounds'
import type { SoundClip } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import DropZone from '../components/admin/mc/sound/DropZone'
import { readSound } from '../components/admin/mc/sound/readSound'
import SoundCard from '../components/admin/mc/sound/SoundCard'
import { CATEGORIES, nameOf, usedBy } from '../components/admin/mc/sound/soundForm'
import SoundWorkshop, { type OpenFile } from '../components/admin/mc/sound/SoundWorkshop'
import '../i18n/admin'
import '../i18n/adminMc'
import './AdminProjectsPage.css'
import '../components/admin/mc/mc.css'
import '../components/admin/mc/sound/sound.css'

/** Ljudbiblioteket: klipp ut ljud ur en fil, och bestäm var i garaget de hörs. */
export default function AdminMcSoundsPage() {
  const { t } = useTranslation('adminMc')
  const { data, error, isPending } = useQuery({ queryKey: ['admin-sounds'], queryFn: listSounds, retry: false })
  const bikes = useQuery({ queryKey: ['admin-motorcycles'], queryFn: listAdminMotorcycles, retry: false }).data ?? []
  /** Ljudet som redigeras. */
  const [editing, setEditing] = useState<string | null>(null)
  /** Filen i klippverktyget. Numret gör att en ny fil börjar om från början. */
  const [workshop, setWorkshop] = useState<{ number: number; open: OpenFile } | null>(null)
  const openFile = (open: OpenFile) => {
    setEditing(null)
    setWorkshop((before) => ({ number: (before?.number ?? 0) + 1, open }))
  }

  const read = useMutation({
    mutationFn: async (file: File): Promise<OpenFile> =>
      ({ name: nameOf(file), buffer: await readSound(file), file, category: 'ENGINE', credit: '', sourceUrl: '' }),
    onSuccess: openFile,
  })
  const cutMore = ({ name, category, credit, sourceUrl }: SoundClip, buffer: AudioBuffer) =>
    openFile({ name, buffer, file: null, category, credit, sourceUrl })

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('sounds.title')}</h1>
        </div>
        <Link viewTransition className="btn ghost" to="/admin/mc">{t('edit.all')}</Link>
      </div>

      {workshop
        ? <SoundWorkshop key={workshop.number} open={workshop.open} engines={(data ?? []).filter(({ category }) => category === 'ENGINE')} onClose={() => setWorkshop(null)} />
        : <DropZone busy={read.isPending} onFile={read.mutate} />}
      {read.error && <p className="error" role="alert">{read.error.message}</p>}
      <details className="sound-guide" open={data?.length === 0 && !workshop ? true : undefined}>
        <summary>{t('sounds.guide.title')}</summary>
        <ol>
          <li>{t('sounds.guide.open')}</li>
          <li>{t('sounds.guide.cut')}</li>
          <li>{t('sounds.guide.save')}</li>
          <li>{t('sounds.guide.place')}</li>
        </ol>
      </details>

      {error && <AdminError error={error} what={t('sounds.fetchAll')} />}
      {isPending && <p className="muted">{t('sounds.loading')}</p>}
      {data && CATEGORIES.map((category) => {
        const clips = data.filter((clip) => clip.category === category)
        return (
          <section key={category} className="sound-group" aria-labelledby={`sounds-${category}`}>
            <h2 id={`sounds-${category}`}>{t(`sounds.categories.${category}`)} <span className="muted">{clips.length}</span></h2>
            <p className="muted">{t(`sounds.about.${category}`)}</p>
            {clips.length > 0 && (
              <ul className="sound-list">
                {clips.map((clip) => (
                  <SoundCard key={clip.id} clip={clip} bikes={usedBy(bikes, clip.id)} open={editing === clip.id} onCut={cutMore}
                    onToggle={() => setEditing(editing === clip.id ? null : clip.id)} />
                ))}
              </ul>
            )}
          </section>
        )
      })}
    </div>
  )
}
