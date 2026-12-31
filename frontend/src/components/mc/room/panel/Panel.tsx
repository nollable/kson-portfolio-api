import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { MotorcycleCard } from '../../../../api/types'
import GoldPanel from '../extras/GoldPanel'
import ConeGame from '../games/ConeGame'
import SnakeGame from '../games/SnakeGame'
import type { Engine } from '../sound/useSound'
import BenchPanel from './BenchPanel'
import BikePanel from './BikePanel'
import './Panel.css'
import { GOLD, isGame, type Selection } from './selection'

interface PanelProps {
  /** null innan något har valts. */
  shown: Selection | null
  open: boolean
  onClose: () => void
  /** Alla hojar, till spelet. */
  bikes: MotorcycleCard[]
  /** Hojen man kör i spelet. null utan hojar. */
  rider: MotorcycleCard | null
  onRider: (slug: string) => void
  /** Motorn i den valda hojen. */
  engine: Engine
}

/** Rutan bredvid rummet, eller under det på mobil. Stängd går den inte att nå med tangentbord eller skärmläsare. */
export default function Panel({ shown, open, onClose, bikes, rider, onRider, engine }: PanelProps) {
  const { t } = useTranslation('mc')
  const close = useRef<HTMLButtonElement>(null)
  // Ett spel tar fokus själv.
  const key = open && !isGame(shown) ? shown?.key : undefined
  /** Spelen börjar om från början när de har stängts. */
  const round = open ? 'open' : 'closed'
  useEffect(() => {
    if (key) close.current?.focus({ preventScroll: true })
  }, [key])
  return (
    <aside className={open ? 'room-panel is-open' : 'room-panel'} aria-label={t('panel.label')} inert={!open}>
      {shown && (
        <>
          <button type="button" ref={close} onClick={onClose}>
            <span aria-hidden="true">{'\u2190'}</span> {t('panel.close')}
          </button>
          {shown.kind === 'bike' && (shown.key === GOLD ? <GoldPanel engine={engine} /> : <BikePanel key={shown.key} bike={shown.bike} engine={engine} />)}
          {shown.kind === 'bench' && <BenchPanel />}
          {shown.kind === 'cones' && rider && <ConeGame key={round} bikes={bikes} rider={rider} onRider={onRider} open={open} />}
          {shown.kind === 'snake' && <SnakeGame key={round} open={open} />}
        </>
      )}
    </aside>
  )
}
