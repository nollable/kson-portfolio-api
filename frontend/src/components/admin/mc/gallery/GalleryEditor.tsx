import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deletePhoto, saveGallery } from '../../../../api/adminMotorcycleMedia'
import type { AdminMotorcycle, ImageVisibility, MotorcycleImage } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import PhotoDrop from '../photo/PhotoDrop'
import { usePhotoUpload } from '../photo/usePhotoUpload'
import '../../../../pages/AdminSitePage.css'
import './gallery.css'
import { changeCover, changeVisibility, inGroup, movePhoto, VISIBILITIES } from './galleryOrder'
import PhotoDialog from './PhotoDialog'
import PhotoGroup from './PhotoGroup'

interface GalleryEditorProps {
  bike: AdminMotorcycle
}

/** Fotona på hojen, efter var de syns. Allt utom beskrivningarna sparas direkt. */
export default function GalleryEditor({ bike }: GalleryEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const queryClient = useQueryClient()
  const id = useId()
  const [errors, setErrors] = useState<string[]>([])
  const [news, setNews] = useState('')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  /** Id:t på bilden i rutan. */
  const [opened, setOpened] = useState<string | null>(null)
  const photos = usePhotoUpload(bike.slug, (added) => setNews(t('gallery.uploaded', { count: added.length })))
  const { progress } = photos

  const refresh = () => queryClient.invalidateQueries()

  const save = useMutation({
    mutationFn: (images: MotorcycleImage[]) =>
      saveGallery(bike.slug, images.map(({ id, alt, altEn, cover, visibility }) => ({ id, alt, altEn, cover, visibility }))),
    onMutate: () => setErrors([]),
    onSuccess: refresh,
    onError: (e: Error) => {
      setNews('')
      setErrors([t('gallery.saveFailed', { message: e.message })])
      return refresh()
    },
  })

  const remove = useMutation({
    mutationFn: (image: MotorcycleImage) => deletePhoto(bike.slug, image.id),
    onMutate: () => setErrors([]),
    onSuccess: () => setNews(t('gallery.deleted')),
    onError: (e: Error) => setErrors([t('gallery.deleteFailed', { message: e.message })]),
    onSettled: refresh,
  })

  // Ändringen syns direkt. Går något fel visas det som är sparat igen.
  const images = save.isPending ? save.variables : bike.images
  const busy = save.isPending || remove.isPending || progress !== null
  useUnsavedChanges(progress !== null)
  const ordered = VISIBILITIES.flatMap((group) => inGroup(images, group))
  const positionOf = (image: MotorcycleImage) => ordered.indexOf(image) + 1
  // En bild som har tagits bort är inte markerad längre.
  const chosen = ordered.filter((image) => selected.has(image.id))
  const current = ordered.find((image) => image.id === opened)

  const onFiles = (files: File[]) => {
    setErrors([])
    setNews('')
    void photos.upload(files)
  }

  const setVisibility = (ids: ReadonlySet<string>, to: ImageVisibility) => {
    save.mutate(changeVisibility(images, ids, to))
    setNews(t('gallery.changed', { count: ids.size, to: t(`gallery.group.${to}`) }))
    setSelected(new Set())
  }

  const select = (ids: string[], on: boolean) => setSelected((now) => {
    const next = new Set(now)
    for (const photo of ids) {
      if (on) next.add(photo)
      else next.delete(photo)
    }
    return next
  })

  const handleId = (image: MotorcycleImage) => `${id}-${image.id}`
  const move = (group: ImageVisibility, from: number, to: number) => {
    if (busy) return
    const after = movePhoto(images, group, from, to)
    const moved = inGroup(images, group)[from]
    save.mutate(after)
    setNews(t('gallery.moved', { position: after.indexOf(moved) + 1 }))
    // Rutan byter plats i sidan och tappar då fokus. Samma lösning som i listan över hojar.
    window.setTimeout(() => document.getElementById(handleId(moved))?.focus({ preventScroll: true }), 50)
  }

  const askToDelete = async (image: MotorcycleImage) => {
    const count = bike.log.filter((entry) => entry.images.some((used) => used.image.id === image.id)).length
    const yes = await ask({
      message: count > 0 ? t('gallery.confirmUsed', { count }) : t('gallery.confirm'),
      yes: t('admin:projects.yesDelete'), no: t('admin:common.cancel'), danger: true,
    })
    if (!yes) return
    setOpened(null)
    remove.mutate(image)
  }

  return (
    <section id="gallery" className="admin-card af mc-media" aria-labelledby="gallery-title">
      <div>
        <h2 id="gallery-title">{t('gallery.title')}</h2>
        <span className="af-hint">{t('gallery.hint')}</span>
      </div>
      <PhotoDrop label={t('gallery.add')} disabled={busy} status={progress ? t('gallery.uploading', { ...progress }) : news} onFiles={onFiles} />
      {[...errors, ...photos.errors].length > 0 && (
        <div className="error" role="alert">{[...errors, ...photos.errors].map((error, i) => <p key={i}>{error}</p>)}</div>
      )}
      {images.length === 0 && !progress && <p className="muted">{t('gallery.empty')}</p>}

      {images.length > 0 && VISIBILITIES.map((group) => (
        <PhotoGroup
          key={group}
          group={group}
          photos={inGroup(images, group)}
          selected={selected}
          busy={busy}
          positionOf={positionOf}
          handleId={handleId}
          onSelect={select}
          onOpen={(image) => setOpened(image.id)}
          onMove={(from, to) => move(group, from, to)}
        />
      ))}

      {chosen.length > 0 && (
        <div className="gal-bar" role="group" aria-label={t('gallery.setTo')}>
          <strong aria-live="polite">{t('gallery.selected', { count: chosen.length })}</strong>
          <span className="gal-bar-actions">
            {VISIBILITIES.map((to) => (
              <button key={to} type="button" className="ap-btn primary" disabled={busy} onClick={() => setVisibility(new Set(chosen.map((image) => image.id)), to)}>
                {t(`gallery.visibility.${to}`)}
              </button>
            ))}
            <button type="button" className="ap-btn" onClick={() => setSelected(new Set())}>{t('gallery.clear')}</button>
          </span>
        </div>
      )}

      {current && (
        <PhotoDialog
          key={current.id}
          slug={bike.slug}
          photo={current}
          position={positionOf(current)}
          busy={busy}
          error={errors[0] ?? null}
          onText={({ sv, en }) => save.mutateAsync(images.map((image) => (image.id === current.id ? { ...image, alt: sv.trim(), altEn: en.trim() } : image)))}
          onVisibility={(to) => setVisibility(new Set([current.id]), to)}
          onCover={(cover) => save.mutate(changeCover(images, cover ? current.id : null))}
          onEdited={() => setNews(t('photo.saved'))}
          onDelete={() => void askToDelete(current)}
          onClose={() => setOpened(null)}
        />
      )}
    </section>
  )
}
