import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteMotorcycle, listAdminMotorcycles, saveMotorcycleOrder, saveMotorcycleSpots, updateMotorcycle } from '../api/adminMotorcycles'
import type { AdminMotorcycle } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { asSold } from '../components/admin/mc/motorcycleForm'
import MotorcycleGroup from '../components/admin/mc/MotorcycleGroup'
import { type GroupName, groupOf, GROUPS, reorder } from '../components/admin/mc/motorcycleOrder'
import { type Spots, withSpots } from '../components/admin/mc/spots/floor'
import GarageFloor from '../components/admin/mc/spots/GarageFloor'
import { nameWithYear } from '../components/mc/garage/garageText'
import '../i18n/admin'
import '../i18n/adminMc'
import './AdminProjectsPage.css'
import '../components/admin/mc/mc.css'

const KEY = ['admin-motorcycles']

const handleId = (slug: string) => `mc-handle-${slug}`

/** Alla motorcyklar, dolda inräknade. Härifrån skapas, ändras, sorteras, säljs och tas de bort. */
export default function AdminMcPage() {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const queryClient = useQueryClient()
  const { data, error, isPending } = useQuery({ queryKey: KEY, queryFn: listAdminMotorcycles, retry: false })
  const [actionError, setActionError] = useState<string | null>(null)
  /** Det senaste som hände, för skärmläsare. */
  const [news, setNews] = useState('')

  // Garaget och hojsidorna ska också visa ändringen direkt.
  const refresh = () => queryClient.invalidateQueries()

  const sell = useMutation({
    mutationFn: (bike: AdminMotorcycle) => updateMotorcycle(bike.slug, asSold(bike)),
    onMutate: () => setActionError(null),
    onSuccess: (bike) => setNews(t('list.nowSold', { name: nameWithYear(bike) })),
    onError: (e: Error) => setActionError(t('list.soldFailed', { message: e.message })),
    onSettled: refresh,
  })

  const remove = useMutation({
    mutationFn: (bike: AdminMotorcycle) => deleteMotorcycle(bike.slug),
    onMutate: () => setActionError(null),
    onSuccess: (_, bike) => setNews(t('list.nowDeleted', { name: nameWithYear(bike) })),
    onError: (e: Error) => setActionError(t('list.deleteFailed', { message: e.message })),
    onSettled: refresh,
  })

  // Listan visar den nya ordningen direkt. Går något fel hämtas den riktiga ordningen igen.
  const saveOrder = useMutation({
    mutationFn: (after: AdminMotorcycle[]) => saveMotorcycleOrder(after.map((bike) => bike.slug)),
    onMutate: async (after) => {
      setActionError(null)
      // En hämtning som redan är på väg får inte skriva över den nya ordningen.
      await queryClient.cancelQueries({ queryKey: KEY })
      queryClient.setQueryData(KEY, after)
    },
    onError: (e: Error) => setActionError(t('list.orderFailed', { message: e.message })),
    onSettled: refresh,
  })

  // Som ordningen: hojen står på sin nya plats direkt.
  const saveSpots = useMutation({
    mutationFn: ({ spots }: { spots: Spots; news: string }) => saveMotorcycleSpots(spots),
    onMutate: async ({ spots }) => {
      setActionError(null)
      await queryClient.cancelQueries({ queryKey: KEY })
      queryClient.setQueryData<AdminMotorcycle[]>(KEY, (bikes) => bikes && withSpots(bikes, spots))
    },
    onSuccess: (_, { news }) => setNews(news),
    onError: (e: Error) => setActionError(t('floor.failed', { message: e.message })),
    onSettled: refresh,
  })

  const busy = sell.isPending || remove.isPending || saveOrder.isPending || saveSpots.isPending

  const move = (group: GroupName, from: number, to: number) => {
    if (!data || busy) return
    const members = (bikes: AdminMotorcycle[]) => bikes.filter((bike) => groupOf(bike) === group)
    const bike = members(data)[from]
    const after = reorder(data, group, from, to)
    const position = members(after).indexOf(bike)
    if (position === from) return
    saveOrder.mutate(after)
    setNews(t('list.moved', { name: nameWithYear(bike), position: position + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Utan det här går det bara att trycka piltangenten en gång.
    window.setTimeout(() => document.getElementById(handleId(bike.slug))?.focus({ preventScroll: true }), 50)
  }

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('list.title')}</h1>
        </div>
        <div className="mc-head-actions">
          <Link viewTransition className="btn ghost" to="/admin/site">{t('list.texts')}</Link>
          <Link viewTransition className="btn ghost" to="/admin/mc/sounds">{t('sounds.title')}</Link>
          <Link viewTransition className="btn primary" to="/admin/mc/new">{t('list.new')}</Link>
        </div>
      </div>

      {error && <AdminError error={error} what={t('list.fetchAll')} />}
      {isPending && <p className="muted">{t('list.loading')}</p>}
      {actionError && <p className="error" role="alert">{actionError}</p>}
      <span className="sr-only" aria-live="polite">{news}</span>

      {data?.length === 0 && <p className="muted">{t('list.empty')}</p>}
      {data && data.length > 0 && (
        <>
          <GarageFloor bikes={data} busy={busy} saving={saveSpots.isPending} onChange={(spots, news) => saveSpots.mutate({ spots, news })} />
          <p className="ap-order-note muted" role="status">
            {t(saveOrder.isPending ? 'admin:projects.savingOrder' : 'admin:projects.orderHint')}
          </p>
          {GROUPS.map((group) => (
            <MotorcycleGroup
              key={group}
              group={group}
              bikes={data.filter((bike) => groupOf(bike) === group)}
              busy={busy}
              handleId={handleId}
              onMove={(from, to) => move(group, from, to)}
              onSold={sell.mutate}
              onDelete={remove.mutate}
            />
          ))}
        </>
      )}
    </div>
  )
}
