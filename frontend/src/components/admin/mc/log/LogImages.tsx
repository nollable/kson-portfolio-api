import { type Dispatch, type ReactNode, type SetStateAction, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AdminMotorcycle, LogImageRole, MotorcycleImage } from '../../../../api/types'
import '../../../../pages/AdminSitePage.css'
import { local } from '../../../mc/bike/bikeText'
import DragHandle from '../../DragHandle'
import { moveItem } from '../../projectOrder'
import TextPair from '../../site/TextPair'
import { useDragSort } from '../../useDragSort'
import PhotoDrop from '../photo/PhotoDrop'
import PhotoEditor from '../photo/PhotoEditor'
import { usePhotoUpload } from '../photo/usePhotoUpload'
import { changeImage, countThumbnails, type LogForm, MAX_THUMBNAILS, ROLES, withImages, withoutImage } from './logForm'

interface LogImagesProps {
  bike: AdminMotorcycle
  images: LogForm['images']
  error: ReactNode
  onChange: Dispatch<SetStateAction<LogForm>>
  onUploading: (uploading: boolean) => void
}

const MAX_CAPTION = 500

/** Bilderna i inlägget. Nya laddas upp direkt här, och de som redan finns väljs ur hojens galleri. */
export default function LogImages({ bike, images, error, onChange, onUploading }: LogImagesProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const id = useId()
  const [news, setNews] = useState('')
  const [editing, setEditing] = useState<MotorcycleImage | null>(null)
  const { upload, progress, errors } = usePhotoUpload(bike.slug, (added) => {
    onChange((form) => withImages(form, added.map((image) => image.id)))
    setNews(t('gallery.uploaded', { count: added.length }))
  })
  // En bild som har tagits bort ur galleriet finns inte längre att visa.
  const chosen = images.flatMap((used) => {
    const image = bike.images.find((other) => other.id === used.imageId)
    return image ? [{ ...used, image }] : []
  })
  const thumbnails = countThumbnails(chosen)
  const busy = progress !== null

  const onFiles = async (files: File[]) => {
    setNews('')
    onUploading(true)
    try {
      await upload(files)
    } finally {
      onUploading(false)
    }
  }

  const handleId = (imageId: string) => `${id}-${imageId}`
  const move = (from: number, to: number) => {
    const order = moveItem(chosen, from, to).map((used) => used.imageId)
    onChange((form) => ({
      ...form, images: [...form.images].sort((a, b) => order.indexOf(a.imageId) - order.indexOf(b.imageId)),
    }))
    setNews(t('gallery.moved', { position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Samma lösning som i galleriet.
    window.setTimeout(() => document.getElementById(handleId(chosen[from].imageId))?.focus({ preventScroll: true }), 50)
  }
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(move, false)

  return (
    <fieldset className="af log-pictures">
      <legend className="af-label">{t('log.images')}</legend>
      <PhotoDrop label={t('gallery.add')} disabled={busy} status={progress ? t('gallery.uploading', { ...progress }) : news}
        onFiles={(files) => void onFiles(files)} />
      {errors.length > 0 && <div className="error" role="alert">{errors.map((text, i) => <p key={i}>{text}</p>)}</div>}

      {bike.images.length > 0 && (
        <details className="mc-fold">
          <summary>{t('log.fromGallery')} <span className="af-hint">{t('log.imageCount', { count: bike.images.length })}</span></summary>
          <ul className="log-gallery">
            {bike.images.map((image, i) => {
              const used = images.some((other) => other.imageId === image.id)
              return (
                <li key={image.id} className={used ? 'is-chosen' : undefined}>
                  <label className="log-choice">
                    <img src={image.imageUrl} alt="" width={image.width} height={image.height} loading="lazy" />
                    <span className="af-check">
                      <input type="checkbox" checked={used}
                        onChange={(e) => {
                          const { checked } = e.target
                          onChange((form) => (checked ? withImages(form, [image.id]) : withoutImage(form, image.id)))
                        }} />
                      <span className="log-alt">{local(image.alt, image.altEn) || t('log.image', { position: i + 1 })}</span>
                    </span>
                  </label>
                </li>
              )
            })}
          </ul>
        </details>
      )}

      {chosen.length > 0 && (
        <>
          <span className="af-hint">{t('log.thumbnailHint', { count: thumbnails, max: MAX_THUMBNAILS })}</span>
          <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
            {chosen.map(({ image, imageId, role, thumbnail, caption, captionEn }, i) => {
              const position = i + 1
              const change = (own: Parameters<typeof changeImage>[2]) => onChange((form) => changeImage(form, imageId, own))
              return (
                <li key={imageId} className={`ap-row photo-row log-photo${i === draggedIndex ? ' is-dragged' : ''}`} style={rowStyle(i)}>
                  {chosen.length > 1
                    ? <DragHandle id={handleId(imageId)} label={t('gallery.move', { position })} handle={handleProps(i)} />
                    : <span />}
                  <div className="photo-side">
                    <img className="photo-thumb" src={image.imageUrl} alt="" width={image.width} height={image.height} loading="lazy" />
                    <button type="button" className={thumbnail ? 'ap-btn log-thumb is-on' : 'ap-btn log-thumb'} aria-pressed={thumbnail}
                      aria-label={t('log.thumbnailLabel', { position })} disabled={!thumbnail && thumbnails >= MAX_THUMBNAILS}
                      onClick={() => change({ thumbnail: !thumbnail })}>
                      <span aria-hidden="true">{thumbnail ? '\u2713\u00A0' : ''}</span>{t('log.thumbnail')}
                    </button>
                  </div>
                  <div className="log-photo-fields">
                    {image.visibility === 'HIDDEN' && <span className="site-gap">{t('gallery.hiddenInLog')}</span>}
                    <TextPair label={t('log.caption', { position })} value={{ sv: caption, en: captionEn }} gap={null} multiline maxLength={MAX_CAPTION}
                      onChange={({ sv, en }) => change({ caption: sv, captionEn: en })} />
                    <div className="af-inline">
                      <select aria-label={t('log.role', { position })} value={role}
                        onChange={(e) => change({ role: e.target.value as LogImageRole })}>
                        {ROLES.map((option) => <option key={option} value={option}>{t(`log.roles.${option}`)}</option>)}
                      </select>
                      <button type="button" className="ap-btn" aria-label={t('photo.edit', { position })} onClick={() => setEditing(image)}>
                        {t('photo.title')}
                      </button>
                      <button type="button" className="ap-btn" aria-label={t('log.leaveOut', { position })}
                        onClick={() => onChange((form) => withoutImage(form, imageId))}>
                        {t('log.leaveOutShort')}
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}
      {error}
      {editing && (
        <PhotoEditor slug={bike.slug} photo={editing} onClose={() => setEditing(null)} onSaved={() => {
          setEditing(null)
          setNews(t('photo.saved'))
        }} />
      )}
    </fieldset>
  )
}
