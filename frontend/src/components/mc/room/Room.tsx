import { type CSSProperties, type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../i18n/mc'
import { trackClick } from '../../../api/stats'
import type { MotorcycleCard } from '../../../api/types'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import BikeList from './BikeList'
import { useCamera, usePhone } from './camera'
import { useRider } from './games/useRider'
import { BENCH_HOTSPOT, bikeHotspots, mancaveHotspots, pictureHotspots, TURNING_PICTURE } from './hotspots'
import HotspotLinks from './HotspotLinks'
import type { Zone } from './measures'
import Panel from './panel/Panel'
import { isGame } from './panel/selection'
import { useSelection } from './panel/useSelection'
import { useZoom } from './ride/zoom'
import './Room.css'
import RoomCanvas from './RoomCanvas'
import { useEngine, useMusic } from './sound/useSound'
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

/** När panelen stängs går fokus tillbaka till det som var valt: i rummet, eller i listan om det inte syns där. */
function useFocusReturn(stage: RefObject<HTMLElement | null>, selected: string | null): void {
  const previous = useRef<string | null>(null)
  useEffect(() => {
    if (!selected && previous.current) {
      const room = stage.current?.parentElement
      const target = room?.querySelector<HTMLElement>(`[data-target="${previous.current}"]`)
      target?.focus({ preventScroll: true })
    }
    previous.current = selected
  }, [stage, selected])
}

/** Garaget snett uppifrån, med mancaven till höger. Allt man kan klicka på är länkar och knappar ovanpå canvasen. */
export default function Room({ bikes, heading }: RoomProps) {
  const { t } = useTranslation('mc')
  const standing = useMemo(() => bikes.filter(({ status }) => status !== 'SOLD'), [bikes])
  const sold = useMemo(() => bikes.filter(({ status }) => status === 'SOLD'), [bikes])
  const [rider, setRider] = useRider(bikes)
  const { floor, wall, content } = useRoomContent(standing, sold, rider)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [lampOn, setLampOn] = useState(true)
  const { selection, shown, open, choose, close } = useSelection(
    bikes, (slug) => floor.placed.some(({ bike }) => bike.slug === slug), still)
  const chosen = floor.placed.find(({ bike }) => bike.slug === selection?.key)?.bike.slug ?? null
  const stage = useRef<HTMLDivElement>(null)
  const music = useMusic()
  const engine = useEngine(open && selection?.kind === 'bike' ? selection.bike : null)
  /** Så många gånger någon har klickat på biljardbordet. */
  const [shots, setShots] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const lookAt = useCamera(scroller, still)
  const turn = useTurn(!still && active !== TURNING_PICTURE && wall.places.some((place) => place.length > 1))
  const zoom = useZoom(scroller, chosen !== null, usePhone())
  useFocusReturn(stage, selection?.key ?? null)
  const inGame = isGame(selection)
  useEffect(() => {
    if (inGame) lookAt('mancave')
  }, [inGame, lookAt])
  const spots = [...pictureHotspots(wall, turn), BENCH_HOTSPOT, ...mancaveHotspots(content.look.has), ...bikeHotspots(floor.placed)]
  const wanted = {
    lampOn, highlighted: selection ? null : active, chosen, engineOn: engine.playing, musicOn: music.playing, shots,
  }
  const accent: CSSProperties & Record<'--room-accent', string> = { '--room-accent': content.look.colors.accent }

  const zoneButton = (zone: Zone, className?: string) => (
    <button type="button" className={className} onClick={() => { if (selection) close(); lookAt(zone) }}>{t(`room.zones.${zone}`)}</button>
  )

  return (
    <div className="room" style={accent}>
      <div className="room-bar">
        {heading}
        <div className="room-switches">
          <button type="button" aria-pressed={lampOn} onClick={() => { trackClick('fun:garage-lamp'); setLampOn(!lampOn) }}>
            {t('room.lamp')}
          </button>
          <button type="button" aria-pressed={music.playing} onClick={music.toggle}>{t('room.music')}</button>
        </div>
      </div>
      <div className="room-stage" ref={stage}>
        <div className={chosen ? 'room-view is-locked' : 'room-view'} ref={scroller}>
          <div className="room-inner" style={zoom}>
            <RoomCanvas content={content} wanted={wanted} turn={turn} still={still}
              label={t('room.canvas')} />
            <HotspotLinks spots={spots} active={active} onActive={setActive} inert={selection !== null}
              musicOn={music.playing} onAction={(action) => (action === 'music' ? music.toggle() : setShots(shots + 1))} />
          </div>
        </div>
        <Panel shown={shown} open={open} onClose={close} bikes={bikes} rider={rider} onRider={setRider} engine={engine} />
      </div>
      <div className="room-zones" role="group" aria-label={t('room.camera')}>
        {zoneButton('left', 'phone-only')}
        {zoneButton('workshop')}
        {zoneButton('right', 'phone-only')}
        {zoneButton('mancave')}
      </div>
      <BikeList floor={standing} sold={sold} onChoose={(slug) => {
        choose(slug)
        // Listan ligger under rummet, så på mobil syns inte hojen annars.
        stage.current?.scrollIntoView?.({ block: 'nearest', behavior: still ? 'instant' : 'smooth' })
      }} />
    </div>
  )
}
