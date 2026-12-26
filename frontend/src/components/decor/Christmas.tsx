import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../api/stats'
import { useInView } from '../../hooks/useInView'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { GIFT_BOX, GIFT_LID, LEGS_IN, LEGS_OUT, REINDEER, SLEIGH, SNOWDRIFT } from './christmasArt'
import './Decor.css'
import MiniCv from './MiniCv'
import PixelImage from './PixelImage'
import Snow from './Snow'
import { useRides } from './useRides'

const LIGHTS = ['red', 'gold', 'green', 'blue'] as const

/** Släden och renen i pixlar. Bredden på skärmen styrs av --px i Decor.css. */
const TEAM = { width: 56, height: 20 }
/** Var i bilden säcken är, från vänster. */
const SACK = 0.17

/** Var paketet ligger. Utan left ligger det längst till höger. */
interface Gift {
  id: number
  left?: string
}

/** Turens längd i sekunder: lagom fart på dator, och inte för snabb för ett finger på en smal skärm. */
const rideSeconds = (width: number) => 6 + width / 160

/** Julen: snö, en ljusslinga under menyn och en släde som tappar ett paket med ett litet CV i. */
export default function Christmas() {
  const { t } = useTranslation()
  const lane = useRef<HTMLDivElement>(null)
  const team = useRef<HTMLDivElement>(null)
  const present = useRef<HTMLButtonElement>(null)
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const inView = useInView(lane)
  const { ride, riding, done } = useRides(inView && !still)
  const [dropped, setDropped] = useState<Gift | null>(null)
  const [cv, setCv] = useState<'unopened' | 'open' | 'closed'>('unopened')

  // Släden ska tappa paketet precis där det ligger, så vi räknar ut när säcken är där. Bara på första turen:
  // ändras väntan senare börjar paketet om från början.
  useLayoutEffect(() => {
    if (!riding || !lane.current || !team.current) return
    const { clientWidth: width, style } = lane.current
    const { offsetWidth: length } = team.current
    const total = rideSeconds(width)
    style.setProperty('--ride', `${total}s`)
    if (ride > 1 || !present.current) return
    const place = present.current.offsetLeft + present.current.offsetWidth / 2
    style.setProperty('--wait', `${(total * (place + length * (1 - SACK))) / (width + length)}s`)
  }, [riding, ride])

  const openCv = () => {
    trackClick('fun:gift')
    setCv('open')
  }

  /** Paketet ramlar rakt ner från säcken, men hamnar aldrig utanför kanten. */
  const drop = () => {
    trackClick('fun:sleigh')
    if (still) return setCv('open')
    if (!lane.current || !team.current) return
    const { left: start, width } = lane.current.getBoundingClientRect()
    const box = team.current.getBoundingClientRect()
    const at = (box.left + box.width * SACK - start) / width
    setDropped({ id: (dropped?.id ?? 0) + 1, left: `${Math.min(Math.max(at, 0.1), 0.9) * 100}%` })
  }

  // Den som inte klickar får paketet ändå: första turen tappar det när säcken passerar platsen längst till höger.
  const gift: Gift | null = dropped ?? (still || ride > 0 ? { id: 0 } : null)

  return (
    <>
      <Snow />
      <div ref={lane} className={`decor-lane${inView ? '' : ' is-paused'}`}>
        <div className="lights" aria-hidden="true">
          {LIGHTS.map((color) => <i key={color} className={`lights-${color}`} />)}
        </div>
        <div className="decor-snow" aria-hidden="true"><i className="snow-near" /></div>
        {/* Går inte att nå med tangentbordet: den rör sig, och paketet gör samma sak. */}
        {(riding || still) && (
          <div
            ref={team}
            key={ride}
            className={still ? 'team is-parked' : 'team'}
            aria-hidden="true"
            onClick={drop}
            onAnimationEnd={done}
          >
            <svg viewBox={`0 0 ${TEAM.width} ${TEAM.height}`} shapeRendering="crispEdges">
              <PixelImage art={SLEIGH} y={1} />
              <path d="M27 10h16v1h-16z" fill="#ffd166" />
              <PixelImage art={REINDEER} x={32} />
              <PixelImage art={LEGS_OUT} x={32} y={16} className="legs-out" />
              <PixelImage art={LEGS_IN} x={32} y={16} className="legs-in" />
            </svg>
          </div>
        )}
        {gift && (
          <button
            type="button"
            ref={present}
            key={gift.id}
            className={`gift${cv === 'open' ? ' is-open' : ''}`}
            style={gift.left ? { left: gift.left, '--wait': '0s' } as CSSProperties : undefined}
            aria-label={t('decor.gift')}
            aria-haspopup="dialog"
            onClick={openCv}
          >
            <svg viewBox="0 0 22 17" shapeRendering="crispEdges">
              <PixelImage art={SNOWDRIFT} y={13} />
              <g className="gift-fall">
                <PixelImage art={GIFT_BOX} x={5} y={8} />
                <PixelImage art={GIFT_LID} x={5} y={3} className="gift-lid" />
              </g>
            </svg>
          </button>
        )}
      </div>
      {/* Byggs först när paketet öppnas, så att figuren och CV-statusen inte hämtas i onödan. */}
      {cv !== 'unopened' && <MiniCv open={cv === 'open'} onClose={() => setCv('closed')} />}
    </>
  )
}
