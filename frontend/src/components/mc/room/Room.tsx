import { type CSSProperties, type ReactNode, type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../../../i18n/mc'
import { trackClick } from '../../../api/stats'
import type { MotorcycleCard } from '../../../api/types'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { useFeatures } from '../../../site/features'
import { useSections } from '../../../site/sections'
import { openTerminal } from '../../../site/terminal'
import BikeList from './BikeList'
import { useCamera, usePhone } from './camera'
import StageButton from './extras/StageButton'
import { useExtras } from './extras/useExtras'
import { useRider } from './games/useRider'
import { BENCH_HOTSPOT, bikeHotspots, mancaveHotspots, type RoomAction } from './hotspots'
import ConsoleDialog from './console/ConsoleDialog'
import HotspotLinks from './HotspotLinks'
import type { Zone } from './measures'
import Panel from './panel/Panel'
import { GOLD, isGame, onConsole } from './panel/selection'
import { useClickOutside } from './panel/useClickOutside'
import { useSelection } from './panel/useSelection'
import { rideSeconds } from './ride/path'
import { useZoom } from './ride/zoom'
import './Room.css'
import RoomCanvas from './RoomCanvas'
import { useGarageSounds } from './sound/useGarageSounds'
import { useAmbience, useEngine, useMusic } from './sound/useSound'
import { placeBikes } from './spots'
import { useMouseDrag } from './useMouseDrag'
import { useRoomContent } from './useRoomContent'

interface RoomProps {
  /** Alla hojar, i ordning. */
  bikes: MotorcycleCard[]
  /** Sidans rubrik, som står bredvid lampan. */
  heading: ReactNode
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

/** Garaget snett uppifrån, med de sålda i skuggan till vänster och mancaven till höger. Allt man kan klicka på är länkar och knappar ovanpå canvasen. */
export default function Room({ bikes, heading }: RoomProps) {
  const { t } = useTranslation('mc')
  const standing = useMemo(() => bikes.filter(({ status }) => status !== 'SOLD'), [bikes])
  const sold = useMemo(() => bikes.filter(({ status }) => status === 'SOLD'), [bikes])
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const extras = useExtras(useMemo(() => placeBikes(standing).free, [standing]), still)
  const { gold } = extras
  /** Hojarna man kan välja i rummet och köra i spelet. */
  const everyBike = useMemo(() => (gold ? [...bikes, gold] : bikes), [bikes, gold])
  const [rider, setRider] = useRider(everyBike)
  const { floor, inShade, content } = useRoomContent(useMemo(() => (gold ? [...standing, gold] : standing), [standing, gold]), sold, rider)
  /** Där hojen står i rummet. undefined: den får inte plats, eller finns inte. */
  const placeOf = (slug: string) => [...floor.placed, ...inShade].find(({ bike }) => bike.slug === slug)?.place
  const [lampOn, setLampOn] = useState(true)
  const { selection, shown, open, choose, close } = useSelection(
    everyBike, (slug) => { const place = placeOf(slug); return place ? rideSeconds(place) : 0 }, still)
  const chosen = selection && placeOf(selection.key) ? selection.key : null
  // Guldhojen räknas inte, för då skulle admin avslöja den.
  const counted = chosen && chosen !== GOLD ? `bike:${chosen}` : selection?.kind === 'bench' ? 'bench' : null
  useEffect(() => {
    if (counted) trackClick(`fun:garage-${counted}`)
  }, [counted])
  const stage = useRef<HTMLDivElement>(null)
  const sounds = useGarageSounds()
  const music = useMusic(sounds.music)
  const ambience = useAmbience(sounds.ambience)
  const engine = useEngine(open && selection?.kind === 'bike' ? selection.bike : null)
  /** Så många gånger någon har klickat på biljardbordet. */
  const [shots, setShots] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const lookAt = useCamera(scroller, still)
  const phone = usePhone()
  const mouseDrag = useMouseDrag(chosen === null)
  const zoom = useZoom(scroller, chosen !== null, phone)
  useFocusReturn(stage, selection?.key ?? null)
  const inGame = isGame(selection)
  // Ett spel ska inte försvinna för att man klickar fel.
  useClickOutside(open && !inGame, close)
  /** På mobil ligger spelet under rummet, och då går det att välja något annat i rummet utan att stänga spelet först. */
  const blocked = selection !== null && !(phone && inGame)
  useEffect(() => {
    if (inGame) lookAt('mancave')
  }, [inGame, lookAt])
  const { terminal } = useFeatures()
  const homelab = useSections().includes('homelab')
  const spots = [
    ...bikeHotspots(inShade), BENCH_HOTSPOT, ...mancaveHotspots(content.look.has, { terminal, homelab }),
    ...bikeHotspots(floor.placed), ...extras.spots(floor.free[0]),
  ]
  const toggleMusic = () => {
    if (!music.playing) trackClick('fun:garage-music')
    music.toggle()
  }
  const toggleEngine = () => {
    if (!engine.playing) trackClick('fun:garage-engine')
    engine.toggle()
  }
  const toggleAmbience = () => {
    if (!ambience.playing) trackClick('fun:garage-ambience')
    ambience.toggle()
  }
  const rev = () => {
    trackClick('fun:garage-rev')
    engine.rev()
  }
  const actions: Record<RoomAction, () => void> = {
    music: toggleMusic, pool: () => { trackClick('fun:garage-pool'); sounds.playEffect('POOL'); setShots(shots + 1) }, terminal: () => { trackClick('fun:garage-computer'); openTerminal() }, cat: extras.touchCat, cone: extras.touchCone,
  }
  const wanted = {
    lampOn, highlighted: blocked ? null : active, chosen, engineOn: engine.playing, musicOn: music.playing, shots,
  }
  const accent: CSSProperties & Record<'--room-accent', string> = { '--room-accent': content.look.colors.accent }

  const zoneButton = (zone: Zone, className?: string) => (
    <button type="button" className={className} onClick={() => { trackClick('fun:garage-camera'); if (selection) close(); lookAt(zone) }}>{t(`room.zones.${zone}`)}</button>
  )

  return (
    <div className="room" style={accent}>
      <div className="room-bar">
        {heading}
        <div className="room-switches">
          <button type="button" aria-pressed={lampOn} onClick={() => { trackClick('fun:garage-lamp'); sounds.playEffect('LAMP'); setLampOn(!lampOn) }}>
            {t('room.lamp')}
          </button>
          <button type="button" aria-pressed={music.playing} onClick={toggleMusic}>{t('room.music')}</button>
          {sounds.ambience.length > 0 && (
            <button type="button" aria-pressed={ambience.playing} onClick={toggleAmbience}>{t('room.ambience')}</button>
          )}
        </div>
      </div>
      <div className="room-stage" ref={stage}>
        <div className={chosen ? 'room-view is-locked' : 'room-view'} ref={scroller} {...mouseDrag}>
          <div className="room-inner" style={zoom}>
            <RoomCanvas content={content} wanted={wanted} extras={extras.view} still={still}
              label={t('room.canvas')} />
            <HotspotLinks spots={spots} active={active} onActive={setActive} inert={blocked}
              musicOn={music.playing} onAction={(action) => actions[action]()} />
            {chosen && <StageButton key={chosen} onTrick={() => { if (extras.liftFront(chosen)) engine.rev() }} />}
          </div>
        </div>
        <Panel shown={onConsole(shown) ? null : shown} open={open && !onConsole(shown)} onClose={close} bikes={everyBike} rider={rider} onRider={setRider}
          engine={{ ...engine, toggle: toggleEngine, rev }} />
        <p className="room-note" role="status">{extras.note}</p>
      </div>
      <div className="room-zones" role="group" aria-label={t('room.camera')}>
        {zoneButton('sold')}
        {zoneButton('left', 'phone-only')}
        {zoneButton('workshop')}
        {zoneButton('right', 'phone-only')}
        {zoneButton('mancave')}
      </div>
      <ConsoleDialog shown={onConsole(selection)} onChoose={choose} onClose={() => { if (onConsole(selection)) close() }} />
      <BikeList floor={standing} sold={sold} onChoose={(slug) => {
        choose(slug)
        // Listan ligger under rummet, så på mobil syns inte hojen annars.
        stage.current?.scrollIntoView?.({ block: 'nearest', behavior: still ? 'instant' : 'smooth' })
      }} />
      {sounds.credited.length > 0 && (
        <p className="room-credits">
          {t('room.credits')}{' '}
          {sounds.credited.map(({ id, name, credit, sourceUrl }, i) => (
            <span key={id}>{i > 0 && ', '}{name}: {sourceUrl ? <a href={sourceUrl} target="_blank" rel="noreferrer">{credit}</a> : credit}</span>
          ))}
        </p>
      )}
    </div>
  )
}
