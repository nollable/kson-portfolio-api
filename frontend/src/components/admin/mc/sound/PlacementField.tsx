import { useTranslation } from 'react-i18next'
import type { SoundCategory, SoundPlacement } from '../../../../api/types'
import { PLACEMENTS } from './soundForm'

interface PlacementFieldProps {
  category: SoundCategory
  value: SoundPlacement | null
  disabled?: boolean
  onChange: (placement: SoundPlacement | null) => void
}

/** Var ljudet hörs: en kryssruta när det bara finns en plats, annars en lista. En motor väljs på hojen. */
export default function PlacementField({ category, value, disabled, onChange }: PlacementFieldProps) {
  const { t } = useTranslation('adminMc')
  const places: readonly SoundPlacement[] = PLACEMENTS[category]
  if (places.length === 0) return null
  if (places.length === 1) {
    return (
      <label className="af-check">
        <input type="checkbox" checked={value !== null} disabled={disabled} onChange={(e) => onChange(e.target.checked ? places[0] : null)} />
        {t(`sounds.placement.${places[0]}`)}
      </label>
    )
  }
  return (
    <label className="sound-place">
      <span>{t('sounds.heardWhen')}</span>
      <select value={value ?? ''} disabled={disabled} onChange={(e) => onChange((e.target.value || null) as SoundPlacement | null)}>
        <option value="">{t('sounds.placement.none')}</option>
        {places.map((place) => <option key={place} value={place}>{t(`sounds.placement.${place}`)}</option>)}
      </select>
    </label>
  )
}
