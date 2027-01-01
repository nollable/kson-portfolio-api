import { useTranslation } from 'react-i18next'
import type { ImageVisibility, MotorcycleImage } from '../../../../api/types'
import { MAX_TILES } from '../../../mc/bike/bikeText'
import DragHandle from '../../DragHandle'
import { useDragGrid } from '../../useDragGrid'

interface PhotoGroupProps {
  group: ImageVisibility
  photos: MotorcycleImage[]
  selected: ReadonlySet<string>
  busy: boolean
  /** Bildens nummer i hela galleriet. */
  positionOf: (image: MotorcycleImage) => number
  handleId: (image: MotorcycleImage) => string
  onSelect: (ids: string[], on: boolean) => void
  onOpen: (image: MotorcycleImage) => void
  onMove: (from: number, to: number) => void
}

/** Bilderna med samma läge. De utvalda syns även när de är noll, för där står vad som händer då. */
export default function PhotoGroup({ group, photos, selected, busy, positionOf, handleId, onSelect, onOpen, onMove }: PhotoGroupProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const { listRef, handleProps, tileStyle, tileClass } = useDragGrid(onMove, busy)
  if (photos.length === 0 && group !== 'FEATURED') return null
  // Visningsbilden syns redan överst på sidan och tar ingen ruta.
  const tiles = photos.filter(({ cover }) => !cover).length
  const ids = photos.map((image) => image.id)
  const allSelected = ids.length > 0 && ids.every((id) => selected.has(id))

  return (
    <div className="gal-group">
      <div className="gal-head">
        <h3>{t(`gallery.group.${group}`)} <span className="mc-count">{photos.length}</span></h3>
        {photos.length > 1 && (
          <button type="button" className="ap-btn" onClick={() => onSelect(ids, !allSelected)}>{t(allSelected ? 'gallery.clear' : 'gallery.selectAll')}</button>
        )}
        <p className="af-hint">
          {group !== 'FEATURED' ? t(`gallery.groupHint.${group}`)
            : tiles === 0 ? t('gallery.noneFeatured', { max: MAX_TILES })
            : t('gallery.groupHint.FEATURED', { count: Math.min(tiles, MAX_TILES), max: MAX_TILES })}
          {group === 'FEATURED' && tiles > MAX_TILES && <> {t('gallery.tooMany', { max: MAX_TILES })}</>}
        </p>
      </div>
      {photos.length > 0 && (
        <ul className="gal-grid" ref={listRef}>
          {photos.map((image, i) => {
            const position = positionOf(image)
            const isSelected = selected.has(image.id)
            return (
              <li key={image.id} className={`gal-tile${isSelected ? ' is-selected' : ''}${tileClass(i)}`} style={tileStyle(i)}>
                <button type="button" className="gal-open" aria-haspopup="dialog" aria-label={t('gallery.open', { position })} onClick={() => onOpen(image)}>
                  <img src={image.imageUrl} alt={image.alt} width={image.width} height={image.height} loading="lazy" draggable={false} />
                  {image.cover && <span className="gal-cover">{'\u2605'} {t('gallery.isCover')}</span>}
                </button>
                <label className="gal-check">
                  <input type="checkbox" checked={isSelected} aria-label={t('gallery.select', { position })} onChange={(e) => onSelect([image.id], e.target.checked)} />
                </label>
                {photos.length > 1 && <DragHandle id={handleId(image)} label={t('gallery.move', { position })} handle={handleProps(i)} />}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
