import { trackClick } from '../../api/stats'
import { triggerKonami } from '../../fx/konami'
import { useTranslation } from 'react-i18next'

const KEYS = ['↑', '↑', '↓', '↓', '←', '→', '←', '→', 'B', 'A']

/** Liten pixelrobot i headern. Lever lite för att locka till klick och startar robotarmen. */
export default function KonamiBot() {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      className="kbot"
      onClick={() => { trackClick('fun:robot:header'); triggerKonami() }}
      aria-label={t('robot.wake')}
    >
      <svg viewBox="0 0 16 16" width="32" height="32" aria-hidden="true" shapeRendering="crispEdges">
        <rect className="kbot-led" x="7" y="0" width="2" height="2" />
        <rect x="7.5" y="2" width="1" height="2" fill="#5b6a80" />
        <rect x="2" y="4" width="12" height="9" fill="#2b3648" />
        <rect x="3" y="5" width="10" height="7" fill="#0f1520" />
        <g className="kbot-eyes">
          <rect className="kbot-eye" x="5" y="7" width="2" height="2" />
          <rect className="kbot-eye" x="9" y="7" width="2" height="2" />
        </g>
        <rect x="6" y="10.5" width="4" height="0.8" fill="#5b6a80" />
        <rect x="0" y="7" width="2" height="3" fill="#5b6a80" />
        <rect x="14" y="7" width="2" height="3" fill="#5b6a80" />
        <rect x="5" y="13" width="6" height="2" fill="#2b3648" />
      </svg>
      {/* Viskar då och då, så att den som läser hero-texten ser den i ögonvrån. */}
      <span className="kbot-psst" aria-hidden="true">psst...</span>
      <span className="kbot-tip" role="tooltip">
        <span className="kbot-hi">{t('robot.clickMe')}</span>
        <span className="kbot-keys">
          {KEYS.map((k, i) => (
            <kbd key={i} style={{ animationDelay: `${i * 0.12}s` }}>
              {k}
            </kbd>
          ))}
        </span>
      </span>
    </button>
  )
}
