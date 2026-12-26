import { useTranslation } from 'react-i18next'
import { CLOTHES, type FigureClothes, SLOTS } from '../../../site/clothes'
import { CLICK_MOVES, type ClickMove, type FigureMoves, IDLE_MOVES, type IdleMove } from '../../../site/moves'

/** Uppifrån och ner på figuren, i stället för i den ordning de ritas. */
const PLACES = SLOTS.toReversed()

interface FigureFieldsProps {
  clothes: FigureClothes
  moves: FigureMoves
  weather: boolean
  /** Vädret är på här men av på den publicerade sidan. Då hämtas det inte förrän det är publicerat. */
  weatherWaits: boolean
  onClothes: (clothes: FigureClothes) => void
  onMoves: (moves: FigureMoves) => void
  onWeather: (on: boolean) => void
  /** Spelar rörelsen på figuren när den väljs. */
  onTryMove: (move: ClickMove) => void
}

/** Vad figuren har på sig, plats för plats, och hur den rör sig. Figuren i FigurePreview byter om och rör sig direkt. */
export default function FigureFields({ clothes, moves, weather, weatherWaits, onClothes, onMoves, onWeather, onTryMove }: FigureFieldsProps) {
  const { t } = useTranslation('admin')
  return (
    <>
      <div className="site-figure">
        <div className="site-figure-moves">
          <label className="af-field">
            <span className="af-label">{t('site.figure.idle')}</span>
            <select value={moves.idle} onChange={(e) => onMoves({ ...moves, idle: e.target.value as IdleMove })}>
              {IDLE_MOVES.map((move) => <option key={move} value={move}>{t(`site.figure.moves.${move}`)}</option>)}
            </select>
          </label>
          <label className="af-field">
            <span className="af-label">{t('site.figure.click')}</span>
            <select
              value={moves.click}
              onChange={(e) => {
                const move = e.target.value as ClickMove
                onMoves({ ...moves, click: move })
                onTryMove(move)
              }}
            >
              {CLICK_MOVES.map((move) => <option key={move} value={move}>{t(`site.figure.moves.${move}`)}</option>)}
            </select>
          </label>
        </div>
        <div className="site-figure-places">
          {PLACES.map((slot) => (
            <label key={slot} className="af-field">
              <span className="af-label">{t(`site.figure.places.${slot}`)}</span>
              <select value={clothes[slot]} onChange={(e) => onClothes({ ...clothes, [slot]: e.target.value })}>
                <option value="AUTO">{t('site.figure.auto')}</option>
                <option value="NONE">{t(slot === 'body' ? 'site.figure.tshirt' : 'site.figure.none')}</option>
                {CLOTHES[slot].map((garment) => (
                  <option key={garment} value={garment}>{t(`site.figure.clothes.${garment}`)}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </div>
      <span className="af-hint">{t('site.figure.hint')}</span>
      <label className="af-check">
        <input type="checkbox" role="switch" checked={weather} onChange={(e) => onWeather(e.target.checked)} />
        {t('site.figure.weather')}
      </label>
      <span className="af-hint">{t('site.figure.weatherHint')}</span>
      {weatherWaits && <p className="site-gap">{t('site.figure.weatherWaits')}</p>}
    </>
  )
}
