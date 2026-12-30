import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { LogImageRole, MotorcycleImage } from '../../../../api/types'
import { local } from '../../../mc/bike/bikeText'
import { type LogForm, ROLES } from './logForm'

interface LogImagePickerProps {
  gallery: MotorcycleImage[]
  chosen: LogForm['images']
  error: ReactNode
  /** null väljer bort bilden. */
  onChoose: (imageId: string, role: LogImageRole | null) => void
}

/** Bilderna i inlägget väljs ur hojens galleri, med en roll per bild. */
export default function LogImagePicker({ gallery, chosen, error, onChoose }: LogImagePickerProps) {
  const { t } = useTranslation('adminMc')
  return (
    <fieldset className="log-pictures">
      <legend className="af-label">{t('log.images')}</legend>
      <span className="af-hint">{t(gallery.length === 0 ? 'log.noImages' : 'log.imagesHint')}</span>
      {gallery.length > 0 && (
        <ul>
          {gallery.map((image, i) => {
            const role = chosen.find((used) => used.imageId === image.id)?.role
            const position = i + 1
            return (
              <li key={image.id} className={role ? 'is-chosen' : undefined}>
                <label className="log-choice">
                  <img src={image.imageUrl} alt="" width={image.width} height={image.height} loading="lazy" />
                  <span className="af-check">
                    <input type="checkbox" checked={role !== undefined}
                      onChange={(e) => onChoose(image.id, e.target.checked ? 'NORMAL' : null)} />
                    <span className="log-alt">{local(image.alt, image.altEn) || t('log.image', { position })}</span>
                  </span>
                </label>
                {role && (
                  <select aria-label={t('log.role', { position })} value={role}
                    onChange={(e) => onChoose(image.id, e.target.value as LogImageRole)}>
                    {ROLES.map((option) => <option key={option} value={option}>{t(`log.roles.${option}`)}</option>)}
                  </select>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {error}
    </fieldset>
  )
}
