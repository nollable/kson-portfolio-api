import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../i18n/mc'
import { trackClick } from '../../../api/stats'
import type { MotorcycleCard } from '../../../api/types'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import BikeList from './BikeList'
import { useCamera } from './camera'
import { bikeHotspots, pictureHotspots, TURNING_PICTURE } from './hotspots'
import HotspotLinks from './HotspotLinks'
import type { Zone } from './measures'
import './Room.css'
import RoomCanvas from './RoomCanvas'
import { useRoomContent } from './useRoomContent'

interface RoomProps {
  /** Alla hojar, i ordning. */
  bikes: MotorcycleCard[]
  /** Sidans rubrik, som står bredvid lampan. */
  heading: ReactNode
}

/** Så länge visar den sista tavlan samma hoj. */
const TURN_MS = 4000

/** Räknas upp varje gång den sista tavlan ska bläddra. */
function useTurn(running: boolean): number {
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setTurn((before) => before + 1), TURN_MS)
    return () => window.clearInterval(timer)
  }, [running])
  return turn
}

/** Garaget snett uppifrån, med mancaven till höger. Allt man kan klicka på är länkar och knappar ovanpå canvasen. */
export default function Room({ bikes, heading }: RoomProps) {
  const { t } = useTranslation('mc')
  const standing = useMemo(() => bikes.filter(({ status }) => status !== 'SOLD'), [bikes])
  const sold = useMemo(() => bikes.filter(({ status }) => status === 'SOLD'), [bikes])
  const { floor, wall, content } = useRoomContent(standing, sold)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [lampOn, setLampOn] = useState(true)
  const [active, setActive] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const lookAt = useCamera(scroller, still)
  const turn = useTurn(!still && active !== TURNING_PICTURE && wall.places.some((place) => place.length > 1))
  const spots = [...pictureHotspots(wall, turn), ...bikeHotspots(floor.placed)]
  const accent: CSSProperties & Record<'--room-accent', string> = { '--room-accent': content.look.colors.accent }

  const zoneButton = (zone: Zone, className?: string) => (
    <button type="button" className={className} onClick={() => lookAt(zone)}>{t(`room.zones.${zone}`)}</button>
  )

  return (
    <div className="room" style={accent}>
      <div className="room-bar">
        {heading}
        <button type="button" aria-pressed={lampOn} onClick={() => { trackClick('fun:garage-lamp'); setLampOn(!lampOn) }}>
          {t('room.lamp')}
        </button>
      </div>
      <div className="room-view" ref={scroller}>
        <div className="room-inner">
          <RoomCanvas content={content} lampOn={lampOn} highlighted={active} turn={turn} still={still} label={t('room.canvas')} />
          <HotspotLinks spots={spots} active={active} onActive={setActive} />
        </div>
      </div>
      <div className="room-zones" role="group" aria-label={t('room.camera')}>
        {zoneButton('left', 'phone-only')}
        {zoneButton('workshop')}
        {zoneButton('right', 'phone-only')}
        {zoneButton('mancave')}
      </div>
      <BikeList floor={standing} sold={sold} />
    </div>
  )
}
