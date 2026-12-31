import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { nameWithYear } from '../garage/garageText'
import type { Hotspot, RoomAction } from './hotspots'
import { ROOM } from './measures'

interface HotspotLinksProps {
  spots: Hotspot[]
  /** Ytan man pekar på eller har fokus på. */
  active: string | null
  onActive: (key: string | null) => void
  onAction: (action: RoomAction) => void
  musicOn: boolean
  /** Medan något är valt går ytorna inte att nå. */
  inert: boolean
}

const acrossRoom = (x: number) => `${(x / ROOM.width) * 100}%`
const downRoom = (y: number) => `${(y / ROOM.height) * 100}%`

const area = ({ x, y, width, height }: Hotspot): CSSProperties =>
  ({ left: acrossRoom(x), top: downRoom(y), width: acrossRoom(width), height: downRoom(height) })

/** Namnet ovanför ytan, men aldrig utanför rummet. */
const above = ({ x, y, width }: Hotspot): CSSProperties =>
  ({ left: acrossRoom(Math.max(110, Math.min(ROOM.width - 110, x + width / 2))), top: downRoom(Math.max(26, y)) })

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
          className: 'room-hotspot', style: area(spot), 'aria-label': label(spot),
          onPointerEnter: () => onActive(spot.key), onPointerLeave: () => onActive(null),
          onFocus: () => onActive(spot.key), onBlur: () => onActive(null),
        }
        return 'target' in spot
          ? <Link key={spot.key} {...shared} preventScrollReset to={{ search, hash: spot.target }} data-target={spot.target} />
          : <button key={spot.key} {...shared} type="button" aria-pressed={spot.action === 'music' ? musicOn : undefined} onClick={() => onAction(spot.action)} />
      })}
      {shown && !inert && <span className="room-tip" style={above(shown)} aria-hidden="true">{label(shown)}</span>}
    </div>
  )
}
