import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Theme } from '../../../api/types'
import { CLOTHES, type FigureClothes, SLOTS } from '../../../site/clothes'
import type { Pose } from '../../../site/clothesImages'
import { useOutfit } from '../../../site/figure'
import Figure from '../../home/Figure'

/** Uppifrån och ner på figuren, i stället för i den ordning de ritas. */
const PLACES = SLOTS.toReversed()

interface FigureFieldsProps {
  clothes: FigureClothes
  weather: boolean
  /** Temat i formuläret, som kan ge figuren högtidskläder. */
  theme: Theme
  onClothes: (clothes: FigureClothes) => void
  onWeather: (on: boolean) => void
}

/** Vad figuren har på sig, plats för plats, med figuren bredvid som byter om direkt. */
export default function FigureFields({ clothes, weather, theme, onClothes, onWeather }: FigureFieldsProps) {
  const { t } = useTranslation('admin')
  const [pose, setPose] = useState<Pose>('arms')
  const outfit = useOutfit(clothes, weather, theme)
  return (
    <>
      <div className="site-figure">
        <div className="site-figure-preview">
          <Figure pose={pose} outfit={outfit} size={192} alt={t('site.figure.preview')} />
          <button type="button" className="inbox-btn" onClick={() => setPose(pose === 'arms' ? 'thumbs' : 'arms')}>
            {t('site.figure.pose')}
          </button>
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
