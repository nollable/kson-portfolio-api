import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { nameWithYear } from '../garage/garageText'
import type { Hotspot } from './hotspots'
import { ROOM } from './measures'

interface HotspotLinksProps {
  spots: Hotspot[]
  /** Ytan man pekar på eller har fokus på. */
  active: string | null
  onActive: (key: string | null) => void
}

const acrossRoom = (x: number) => `${(x / ROOM.width) * 100}%`
const downRoom = (y: number) => `${(y / ROOM.height) * 100}%`

const area = ({ x, y, width, height }: Hotspot): CSSProperties =>
  ({ left: acrossRoom(x), top: downRoom(y), width: acrossRoom(width), height: downRoom(height) })

/** Namnet ovanför ytan, men aldrig utanför rummet. */
const above = ({ x, y, width }: Hotspot): CSSProperties =>
  ({ left: acrossRoom(Math.max(110, Math.min(ROOM.width - 110, x + width / 2))), top: downRoom(Math.max(26, y)) })

/** Riktiga länkar ovanpå canvasen, så att rummet går att använda med tangentbord och skärmläsare. */
export default function HotspotLinks({ spots, active, onActive }: HotspotLinksProps) {
  const { t } = useTranslation('mc')
  const label = ({ bike, sold }: Hotspot) => {
    const name = nameWithYear(bike)
    return sold ? t('room.soldName', { name }) : name
  }
  const shown = spots.find(({ key }) => key === active)
  return (
    <>
      {spots.map((spot) => (
        <Link key={spot.key} viewTransition to={`/mc/${spot.bike.slug}`} className="room-hotspot" style={area(spot)}
          aria-label={label(spot)}
          onPointerEnter={() => onActive(spot.key)} onPointerLeave={() => onActive(null)}
          onFocus={() => onActive(spot.key)} onBlur={() => onActive(null)} />
      ))}
      {shown && <span className="room-tip" style={above(shown)} aria-hidden="true">{label(shown)}</span>}
    </>
  )
}
