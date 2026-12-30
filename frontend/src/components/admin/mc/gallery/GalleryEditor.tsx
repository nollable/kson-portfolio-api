import { type ChangeEvent, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addPhoto, deletePhoto, type GalleryImageInput, saveGallery } from '../../../../api/adminMotorcycleMedia'
import type { AdminMotorcycle, MotorcycleImage, Translated } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import DragHandle from '../../DragHandle'
import { moveItem } from '../../projectOrder'
import TextPair from '../../site/TextPair'
import { useDragSort } from '../../useDragSort'
import { PhotoError, toWebp } from './toWebp'
import '../../../../pages/AdminSitePage.css'
import './gallery.css'

interface GalleryEditorProps {
  bike: AdminMotorcycle
}

interface Progress {
  number: number
  total: number
}

const MAX_ALT = 200

/** Fotona på hojen. Ordningen och stjärnan sparas direkt, bildtexterna med en knapp. */
export default function GalleryEditor({ bike }: GalleryEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const queryClient = useQueryClient()
  const id = useId()
  const fileInput = useRef<HTMLInputElement>(null)
  /** Bildtexterna som är ändrade men inte sparade. */
  const [texts, setTexts] = useState<Record<string, Translated>>({})
  const [progress, setProgress] = useState<Progress | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [news, setNews] = useState('')

  const refresh = () => queryClient.invalidateQueries()
  const textOf = (image: MotorcycleImage): Translated => texts[image.id] ?? { sv: image.alt, en: image.altEn }
  const isEdited = (image: MotorcycleImage) => textOf(image).sv !== image.alt || textOf(image).en !== image.altEn

  const save = useMutation({
    mutationFn: (images: MotorcycleImage[]) => saveGallery(bike.slug, images.map((image): GalleryImageInput => {
      const { sv, en } = textOf(image)
      return { id: image.id, alt: sv.trim(), altEn: en.trim(), cover: image.cover }
    })),
    onMutate: () => {
      setErrors([])
      return texts
    },
    onSuccess: async (_, images, sent) => {
      await refresh()
      // Det som skrevs medan det sparades är kvar.
      setTexts((now) => Object.fromEntries(Object.entries(now).filter(([key, text]) => text !== sent[key])))
      return images
    },
    onError: (e: Error) => {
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

  // Listan visar ändringen direkt. Går något fel visas den sparade igen.
  const images = save.isPending ? save.variables : bike.images
  const busy = save.isPending || remove.isPending || progress !== null
  const edited = images.some(isEdited)
  useUnsavedChanges(edited || progress !== null)

  const problemText = (e: unknown) =>
    e instanceof PhotoError ? t(`gallery.problem.${e.problem}`) : e instanceof Error ? e.message : String(e)

  const upload = async (files: File[]) => {
    const failed: string[] = []
    setErrors([])
    setNews('')
    // En i taget, så att ordningen blir den man valde och mobilens minne räcker.
    for (const [i, file] of files.entries()) {
      setProgress({ number: i + 1, total: files.length })
      try {
        await addPhoto(bike.slug, await toWebp(file))
      } catch (e) {
        failed.push(t('gallery.uploadFailed', { name: file.name, message: problemText(e) }))
      }
    }
    setErrors(failed)
    await refresh()
    setProgress(null)
    const count = files.length - failed.length
    if (count > 0) setNews(t('gallery.uploaded', { count }))
  }

  const onFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])]
    // Annars händer inget när samma foto väljs igen.
    e.target.value = ''
    if (files.length > 0) void upload(files)
  }

  const handleId = (image: MotorcycleImage) => `${id}-${image.id}`
  const move = (from: number, to: number) => {
    if (busy) return
    save.mutate(moveItem(images, from, to))
    setNews(t('gallery.moved', { position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Samma lösning som i listan över hojar.
    window.setTimeout(() => document.getElementById(handleId(images[from]))?.focus({ preventScroll: true }), 50)
  }
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(move, busy)

  const toggleCover = (image: MotorcycleImage) =>
    save.mutate(images.map((other) => ({ ...other, cover: other.id === image.id && !image.cover })))

  const askToDelete = async (image: MotorcycleImage) => {
    const count = bike.log.filter((entry) => entry.images.some((used) => used.image.id === image.id)).length
    const yes = await ask({
      message: count > 0 ? t('gallery.confirmUsed', { count }) : t('gallery.confirm'),
      yes: t('admin:projects.yesDelete'), no: t('admin:common.cancel'), danger: true,
    })
    if (yes) remove.mutate(image)
  }

  return (
    <section id="gallery" className="admin-card af mc-media" aria-labelledby="gallery-title">
      <div>
        <h2 id="gallery-title">{t('gallery.title')}</h2>
        <span className="af-hint">{t('gallery.hint')}</span>
      </div>
      <div className="af-inline">
        <input ref={fileInput} type="file" accept="image/*" multiple hidden aria-label={t('gallery.add')} onChange={onFiles} />
        <button type="button" className="ap-btn primary" disabled={busy} onClick={() => fileInput.current?.click()}>
          {t('gallery.add')}
        </button>
        <span role="status">{progress ? t('gallery.uploading', { ...progress }) : news}</span>
      </div>
      {errors.length > 0 && (
        <div className="error" role="alert">{errors.map((error, i) => <p key={i}>{error}</p>)}</div>
      )}
      {images.length === 0 && !progress && <p className="muted">{t('gallery.empty')}</p>}

      <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
        {images.map((image, i) => (
          <li key={image.id} className={`ap-row photo-row${i === draggedIndex ? ' is-dragged' : ''}`} style={rowStyle(i)}>
            {images.length > 1
              ? <DragHandle id={handleId(image)} label={t('gallery.move', { position: i + 1 })} handle={handleProps(i)} />
              : <span />}
            <div className="photo-side">
              <img className="photo-thumb" src={image.imageUrl} alt="" width={image.width} height={image.height} loading="lazy" />
              <div className="af-inline">
                <button type="button" className={image.cover ? 'ap-btn photo-star is-cover' : 'ap-btn photo-star'} disabled={busy}
                  aria-pressed={image.cover} aria-label={t('gallery.cover', { position: i + 1 })} title={t('gallery.coverHint')}
                  onClick={() => toggleCover(image)}>
                  <span aria-hidden="true">{image.cover ? '\u2605' : '\u2606'}</span>
                </button>
                <button type="button" className="ap-btn danger" disabled={busy} aria-label={t('gallery.remove', { position: i + 1 })}
                  onClick={() => void askToDelete(image)}>
                  {t('admin:common.remove')}
                </button>
              </div>
            </div>
            <TextPair label={t('gallery.alt', { position: i + 1 })} value={textOf(image)} gap={null} maxLength={MAX_ALT}
              onChange={(text) => setTexts((now) => ({ ...now, [image.id]: text }))} />
          </li>
        ))}
      </ul>
      {images.length > 0 && (
        <div>
          <button type="button" className="ap-btn primary" disabled={busy || !edited} onClick={() => save.mutate(images)}>
            {t(save.isPending ? 'admin:edit.saving' : 'gallery.saveTexts')}
          </button>
        </div>
      )}
    </section>
  )
}
