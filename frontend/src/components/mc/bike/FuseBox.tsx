import { useReducer } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../../api/stats'
import type { MotorcycleDetail } from '../../../api/types'
import { bikeTitle } from './bikeText'
import { CIRCUITS, type FuseAction, fuseMessage, fuseReducer, hasPower, lightIsOn, START_STATE } from './fuses'
import PixelBike from './PixelBike'

interface FuseBoxProps {
  bike: MotorcycleDetail
}

/** Säkringsleken: dra ur en säkring och försök starta. Reglerna finns i fuses.ts. */
export default function FuseBox({ bike }: FuseBoxProps) {
  const { t } = useTranslation('mc')
  const [state, dispatch] = useReducer(fuseReducer, START_STATE)
  const act = (action: FuseAction) => {
    trackClick('fun:fuse-box')
    dispatch(action)
  }
  const lamp = bike.sprite?.lamp
  const lit = lightIsOn(state)
  const message = fuseMessage(state)
  const tone = state.running ? 'ok' : message === 'ready' || message === 'keyIsOff' ? '' : 'warn'

  return (
    <section className="fuse-box">
      <div className="fuse-head">
        <h2>{t('bike.fuse.title')}</h2>
        <p>{t('bike.fuse.intro')}</p>
      </div>
      <div className="fuse-body">
        <div className="fuse-stage">
          <PixelBike bike={bike} alt={t('bike.pixelArt', { name: bikeTitle(bike) })}>
            {lamp && lit && (
              <path className="fuse-beam" d={`M${lamp.x + lamp.w} ${lamp.y}L120 ${lamp.y - 10}V${lamp.y + lamp.h + 22}L${lamp.x + lamp.w} ${lamp.y + lamp.h}Z`} />
            )}
            {lamp && <rect className={lit ? 'fuse-lamp lit' : 'fuse-lamp'} x={lamp.x} y={lamp.y} width={lamp.w} height={lamp.h} />}
            {state.running && <path className="fuse-smoke" d="M5 47h4v3h-4zM1 42h4v3h-4zM0 53h3v2h-3z" />}
          </PixelBike>
          <p className={`fuse-message ${tone}`} role="status">{t(`bike.fuse.message.${message}`)}</p>
        </div>
        <div className="fuse-controls">
          <ul>
            {CIRCUITS.map(({ id }) => {
              const out = state.pulled.includes(id)
              const power = out ? 'out' : hasPower(state, id) ? 'on' : 'dead'
              const name = t(`bike.fuse.circuit.${id}`)
              const action = t(out ? 'bike.fuse.insert' : 'bike.fuse.pull')
              return (
                <li key={id} className={power}>
                  <button type="button" className="fuse-btn" aria-label={`${action}, ${name}`} onClick={() => act({ type: 'fuse', id })}>
                    {action}
                  </button>
                  <span className="fuse-wire" aria-hidden="true" />
                  <span className="fuse-circuit">
                    <strong>{name}</strong>
                    <span>{t(`bike.fuse.power.${power}`)}</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="fuse-start">
            <button type="button" className="fuse-btn" onClick={() => act({ type: 'key' })}>
              {t(state.keyOn ? 'bike.fuse.keyOff' : 'bike.fuse.keyOn')}
            </button>
            <button type="button" className="fuse-btn primary" onClick={() => act({ type: 'start' })}>{t('bike.fuse.start')}</button>
          </div>
        </div>
      </div>
    </section>
  )
}
