import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { trackClick } from '../../../api/stats'
import { nameWithYear } from '../garage/garageText'
import type { Hotspot, RoomAction } from './hotspots'
import { ROOM } from './measures'
import { acrossRoom, downRoom, spotStyle } from './spotStyle'

interface HotspotLinksProps {
  spots: Hotspot[]
  /** Ytan man pekar på eller har fokus på. */
  active: string | null
  onActive: (key: string | null) => void
  onAction: (action: RoomAction) => void
  musicOn: boolean
  /** Ytorna går inte att nå, till exempel medan en hoj är ute. */
  inert: boolean
}

/** En yta som rör sig följer det som ritas på canvasen. */
const moving = ({ seconds }: Hotspot): CSSProperties =>
  (seconds ? { transition: `left ${seconds}s linear, top ${seconds}s linear` } : {})

/** Namnet ovanför ytan, men aldrig utanför rummet. */
const above = ({ x, y, width }: Hotspot): CSSProperties =>
  ({ left: acrossRoom(Math.max(ROOM.left + 110, Math.min(ROOM.right - 110, x + width / 2))), top: downRoom(Math.max(26, y)) })

/** Riktiga länkar och knappar ovanpå canvasen, så att rummet går att använda med tangentbord och skärmläsare. */
export default function HotspotLinks({ spots, active, onActive, onAction, musicOn, inert }: HotspotLinksProps) {
  const { t } = useTranslation('mc')
  const { search } = useLocation()
  const label = ({ name }: Hotspot) => {
    if (typeof name === 'string') return t(name)
    return name.status === 'SOLD' ? t('room.soldName', { name: nameWithYear(name) }) : nameWithYear(name)
  }
  const shown = spots.find(({ key }) => key === active)
  return (
    <div className="room-hotspots" inert={inert}>
      {spots.map((spot) => {
        const shared = {
          className: 'room-hotspot', style: { ...spotStyle(spot), ...moving(spot) }, 'aria-label': label(spot),
          onPointerEnter: () => onActive(spot.key), onPointerLeave: () => onActive(null),
          onFocus: () => onActive(spot.key), onBlur: () => onActive(null),
        }
        if ('to' in spot) return <Link key={spot.key} {...shared} viewTransition to={spot.to} onClick={() => trackClick('fun:garage-rack')} />
        return 'target' in spot
          ? <Link key={spot.key} {...shared} preventScrollReset to={{ search, hash: spot.target }} data-target={spot.target} />
          : <button key={spot.key} {...shared} type="button" aria-pressed={spot.action === 'music' ? musicOn : undefined} onClick={() => onAction(spot.action)} />
      })}
      {shown && !inert && <span key={shown.key} className="room-tip" style={{ ...above(shown), ...moving(shown) }} aria-hidden="true">{label(shown)}</span>}
    </div>
  )
}
