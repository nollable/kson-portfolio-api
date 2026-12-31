import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { updateSound } from '../../../../api/sounds'
import type { AdminMotorcycle, SoundClip, SoundPlacement } from '../../../../api/types'
import { useCloseGuard } from '../../../../hooks/useUnsavedChanges'
import { nameWithYear } from '../../../mc/garage/garageText'
import PlacementField from './PlacementField'
import SoundEditor from './SoundEditor'
import { toForm } from './soundForm'
import { useListen } from './useListen'

interface SoundCardProps {
  clip: SoundClip
  /** Hojarna som har ljudet. */
  bikes: AdminMotorcycle[]
  open: boolean
  onToggle: () => void
  /** Öppnar filen i klippverktyget. */
  onCut: (clip: SoundClip, file: AudioBuffer) => void
}

/** Ett ljud i biblioteket. Var det hörs ändras direkt, resten när det är öppet. */
export default function SoundCard({ clip, bikes, open, onToggle, onCut }: SoundCardProps) {
  const { t } = useTranslation('adminMc')
  const queryClient = useQueryClient()
  const { playing, play, stop } = useListen()
  const { onChanged, mayClose } = useCloseGuard()
  const place = useMutation({
    mutationFn: (placement: SoundPlacement | null) => updateSound(clip.id, { ...toForm(clip), placement, version: clip.version }),
    onSettled: () => queryClient.invalidateQueries(),
  })
  const toggle = async () => {
    if (open && !(await mayClose())) return
    stop()
    onToggle()
  }
  return (
    <li className="admin-card af">
      <div className="sound-row">
        <div>
          <h3>{clip.name}</h3>
          {clip.category === 'ENGINE' ? (
            <p className="muted">
              {t(bikes.length === 0 ? 'sounds.unused' : 'sounds.usedBy')}
              {bikes.map((bike, i) => (
                <span key={bike.slug}>{i > 0 && ', '}<Link viewTransition to={`/admin/mc/${bike.slug}`}>{nameWithYear(bike)}</Link></span>
              ))}
            </p>
          ) : !open && (
            <PlacementField category={clip.category} value={place.isPending ? place.variables : clip.placement} disabled={place.isPending}
              onChange={place.mutate} />
          )}
        </div>
        <div className="af-inline">
          {!open && (
            <button type="button" className="ap-btn" onClick={() => (playing ? stop() : play(clip))}>
              {t(playing ? 'edit.stop' : 'edit.listen')}
            </button>
          )}
          <button type="button" className="ap-btn" aria-expanded={open} onClick={() => void toggle()}>
            {t(open ? 'sounds.close' : 'sounds.edit')}
          </button>
        </div>
      </div>
      {place.error && <p className="error" role="alert">{place.error.message}</p>}
      {open && <SoundEditor clip={clip} bikes={bikes} onChanged={onChanged} onCut={onCut} />}
    </li>
  )
}
