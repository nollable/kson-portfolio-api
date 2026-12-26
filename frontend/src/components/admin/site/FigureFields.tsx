import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Theme } from '../../../api/types'
import { CLOTHES, type FigureClothes, SLOTS } from '../../../site/clothes'
import type { Pose } from '../../../site/clothesImages'
import { useOutfit } from '../../../site/figure'
import { CLICK_MOVES, type ClickMove, type FigureMoves, IDLE_MOVES, type IdleMove, playMove } from '../../../site/moves'
import Figure from '../../home/Figure'

/** Uppifrån och ner på figuren, i stället för i den ordning de ritas. */
const PLACES = SLOTS.toReversed()

interface FigureFieldsProps {
  clothes: FigureClothes
  moves: FigureMoves
  weather: boolean
  /** Temat i formuläret, som kan ge figuren högtidskläder. */
  theme: Theme
  onClothes: (clothes: FigureClothes) => void
  onMoves: (moves: FigureMoves) => void
  onWeather: (on: boolean) => void
}

/** Vad figuren har på sig, plats för plats, och hur den rör sig. Figuren bredvid byter om och rör sig direkt. */
export default function FigureFields({ clothes, moves, weather, theme, onClothes, onMoves, onWeather }: FigureFieldsProps) {
  const { t } = useTranslation('admin')
  const [pose, setPose] = useState<Pose>('arms')
  const figure = useRef<HTMLSpanElement>(null)
  const outfit = useOutfit(clothes, weather, theme)
  return (
    <>
      <div className="site-figure">
        <div className="site-figure-preview">
          <Figure ref={figure} pose={pose} outfit={outfit} idle={moves.idle} size={192} alt={t('site.figure.preview')} />
          <button type="button" className="inbox-btn" onClick={() => setPose(pose === 'arms' ? 'thumbs' : 'arms')}>
            {t('site.figure.pose')}
          </button>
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
                playMove(figure.current, move)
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
    </>
  )
}
