import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { replacePhoto } from '../../../../api/adminMotorcycleMedia'
import type { MotorcycleImage } from '../../../../api/types'
import { isChanged } from '../../../../hooks/useUnsavedChanges'
import { toWebp } from '../gallery/toWebp'
import { centeredCrop, changeCrop, CORNERS, type Crop, type CropPart, NO_EDIT, turnedSize, turnRight, WHOLE } from './photoEdit'
import { usePhotoProblem } from './usePhotoUpload'
import './photo.css'

/** Bredd genom höjd i pixlar. */
const SHAPES = { free: null, wide: 16 / 9, classic: 4 / 3, square: 1, tall: 3 / 4 } as const
const TONES = ['brightness', 'contrast'] as const
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const STEP = 0.01

interface PhotoEditorProps {
  slug: string
  photo: MotorcycleImage
  onClose: () => void
  onSaved: () => void
}

/** Vrid, beskär och ändra ljuset på ett uppladdat foto. Det sparas som en ny fil på samma plats i galleriet och loggen. */
export default function PhotoEditor({ slug, photo, onClose, onSaved }: PhotoEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const queryClient = useQueryClient()
  const problemText = usePhotoProblem()
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const drag = useRef<{ part: CropPart; x: number; y: number; crop: Crop } | null>(null)
  const [edit, setEdit] = useState(NO_EDIT)
  const [shape, setShape] = useState<keyof typeof SHAPES>('free')

  useEffect(() => dialog.current?.showModal(), [])

  const size = turnedSize(photo, edit.turns)
  const ratioFor = (name: keyof typeof SHAPES, { width, height } = size) => {
    const ratio = SHAPES[name]
    return ratio === null ? null : (ratio * height) / width
  }
  const setCrop = (crop: Crop) => setEdit((now) => ({ ...now, crop }))

  const save = useMutation({
    mutationFn: async () => {
      const answer = await fetch(photo.imageUrl)
      if (!answer.ok) throw new Error(String(answer.status))
      return replacePhoto(slug, photo.id, await toWebp(await answer.blob(), edit))
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      onSaved()
    },
  })

  const chooseShape = (name: keyof typeof SHAPES) => {
    setShape(name)
    const ratio = ratioFor(name)
    if (ratio !== null) setCrop(centeredCrop(ratio))
  }
  const turn = () => {
    const turned = turnRight(edit)
    // En vald form gäller även när bilden ligger åt andra hållet.
    const ratio = ratioFor(shape, turnedSize(photo, turned.turns))
    setEdit(ratio === null ? turned : { ...turned, crop: centeredCrop(ratio) })
  }

  const startDrag = (e: PointerEvent<HTMLElement>, part: CropPart) => {
    if (e.button !== 0) return
    // Hörnen ligger i rutan, som annars också skulle börja flyttas.
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { part, x: e.clientX, y: e.clientY, crop: edit.crop }
  }
  const onPointerMove = (e: PointerEvent) => {
    const box = stage.current?.getBoundingClientRect()
    if (!drag.current || !box) return
    const { part, x, y, crop } = drag.current
    setCrop(changeCrop(crop, part, (e.clientX - x) / box.width, (e.clientY - y) / box.height, ratioFor(shape)))
  }
  const endDrag = () => {
    drag.current = null
  }
  const onArrow = (part: CropPart) => (e: KeyboardEvent) => {
    const arrow = ARROWS[e.key]
    if (!arrow) return
    e.preventDefault()
    e.stopPropagation()
    setCrop(changeCrop(edit.crop, part, arrow[0] * STEP, arrow[1] * STEP, ratioFor(shape)))
  }

  const { x, y, w, h } = edit.crop
  const percent = (part: number) => `${part * 100}%`
  const changed = isChanged(NO_EDIT, edit)

  // Utanför formuläret som bilden kan ligga i, så att Enter i ett reglage inte sparar det.
  return createPortal(
    <dialog ref={dialog} className="cf-dialog photo-editor" aria-label={t('photo.title')}
      onCancel={(e) => { if (save.isPending) e.preventDefault() }}
      onClose={onClose}
      onKeyDown={(e) => e.stopPropagation()}>
      <div className="cf-dialog-bar">
        <span>{t('photo.title')}</span>
        <button type="button" className="cf-dialog-close" aria-label={t('admin:common.close')} disabled={save.isPending}
          onClick={() => dialog.current?.close()}>
          {'\u2715'}
        </button>
      </div>
      <div className="photo-editor-body">
        <div className="photo-stage" ref={stage} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}
          style={{ aspectRatio: `${size.width} / ${size.height}`, maxWidth: `calc(52dvh * ${size.width / size.height})` }}>
          <img src={photo.imageUrl} alt="" draggable={false} style={{
            // Måtten före vridningen, i andelar av scenen.
            width: percent(photo.width / size.width), height: percent(photo.height / size.height),
            transform: `translate(-50%, -50%) rotate(${edit.turns * 90}deg)`,
            filter: `brightness(${edit.brightness}%) contrast(${edit.contrast}%)`,
          }} />
          <div className="photo-crop" role="group" tabIndex={0} aria-label={t('photo.crop')}
            style={{ left: percent(x), top: percent(y), width: percent(w), height: percent(h) }}
            onPointerDown={(e) => startDrag(e, 'move')} onKeyDown={onArrow('move')}>
            {CORNERS.map((corner) => (
              <button key={corner} type="button" className={`photo-corner ${corner}`} aria-label={t(`photo.corner.${corner}`)}
                onPointerDown={(e) => startDrag(e, corner)} onKeyDown={onArrow(corner)} />
            ))}
          </div>
        </div>
        <span className="af-hint">{t('photo.hint')}</span>

        <div className="af-inline">
          <button type="button" className="ap-btn" onClick={turn}>{'\u21BB'} {t('photo.turn')}</button>
          <span className="photo-shapes" role="group" aria-label={t('photo.shapeLabel')}>
            {(Object.keys(SHAPES) as (keyof typeof SHAPES)[]).map((name) => (
              <button key={name} type="button" className={name === shape ? 'ap-btn primary' : 'ap-btn'} aria-pressed={name === shape}
                onClick={() => chooseShape(name)}>
                {t(`photo.shape.${name}`)}
              </button>
            ))}
          </span>
        </div>
        <div className="photo-tones">
          {TONES.map((tone) => (
            <label key={tone}>
              <span>{t(`photo.${tone}`, { percent: edit[tone] })}</span>
              <input type="range" min={50} max={150} value={edit[tone]}
                onChange={(e) => setEdit((now) => ({ ...now, [tone]: Number(e.target.value) }))} />
            </label>
          ))}
        </div>
        {save.error && <p className="error" role="alert">{t('photo.failed', { message: problemText(save.error) })}</p>}
        <p className="af-hint">{t('photo.permanent')}</p>
        <div className="af-inline">
          <button type="button" className="ap-btn primary" disabled={!changed || save.isPending} onClick={() => save.mutate()}>
            {t(save.isPending ? 'admin:edit.saving' : 'photo.save')}
          </button>
          <button type="button" className="ap-btn" disabled={!changed || save.isPending} onClick={() => {
            setEdit({ ...NO_EDIT, crop: WHOLE })
            setShape('free')
          }}>
            {t('photo.reset')}
          </button>
          <button type="button" className="ap-btn" disabled={save.isPending} onClick={() => dialog.current?.close()}>
            {t('admin:common.cancel')}
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
