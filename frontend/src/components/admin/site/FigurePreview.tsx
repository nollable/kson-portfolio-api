import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import type { Outfit } from '../../../site/clothes'
import type { Pose } from '../../../site/clothesImages'
import { useTheme } from '../../../site/theme'
import { pick } from '../../../site/translated'
import { useWeather, weatherLine } from '../../../site/weather'
import { contactLines } from '../../home/contactLines'
import Figure from '../../home/Figure'
import Scene from '../../home/Scene'
import type { FigureControl } from '../../home/useFigure'
import type { SiteForm } from './siteForm'

interface FigurePreviewProps {
  form: Pick<SiteForm, 'theme' | 'moves' | 'weather' | 'lines' | 'features' | 'sections'>
  outfit: Outfit
  /** Så att valet av rörelse kan spelas på figuren. */
  figure: FigureControl
}

/** Figuren som i kontaktkortet, med temat, kläderna, vädret och replikerna i formuläret. Inget behöver sparas först. */
export default function FigurePreview({ form, outfit, figure: { ref, face, flap, play } }: FigurePreviewProps) {
  const { t } = useTranslation('admin')
  const { t: site, i18n } = useTranslation()
  const [pose, setPose] = useState<Pose>('arms')
  const [line, setLine] = useState(0)
  const narrow = useMediaQuery('(max-width: 900px)')
  const theme = useTheme(form.theme)
  const weather = useWeather(form.weather)

  // Samma regler som i kontaktkortet: robotarna hör till kartan, och vädret tar den första repliken.
  const robots = form.features.robots && form.sections.some(({ id, visible }) => id === 'karta' && visible)
  const lines = contactLines(form.lines.map(({ value }) => value), robots)
  const index = lines.length > 0 ? line % lines.length : -1
  const text = index === 0 && weather ? weatherLine(weather, site) : index < 0 ? '' : pick(lines[index], i18n.language)

  return (
    <div className="site-preview" role="group" aria-label={t('site.preview.title')}>
      {/* data-theme ger bara den här rutan temats färger. Resten av admin är neutral. */}
      <div className="site-preview-stage" data-theme={theme ?? undefined}>
        {form.features.scene && <Scene weather={weather} />}
        {index >= 0 && <p className="contact-bubble" aria-live="polite">{text}</p>}
        <button
          type="button"
          className="contact-avatar"
          aria-label={t('site.preview.next')}
          onClick={() => {
            play(form.moves.click)
            setLine(line + 1)
          }}
        >
          <Figure ref={ref} pose={pose} face={face} flap={flap} outfit={outfit} idle={form.moves.idle} size={narrow ? 128 : 192} alt={t('site.figure.preview')} />
        </button>
      </div>
      <div className="site-preview-foot">
        <span>{t('site.preview.hint')}</span>
        <button type="button" className="inbox-btn" onClick={() => setPose(pose === 'arms' ? 'thumbs' : 'arms')}>
          {t('site.figure.pose')}
        </button>
      </div>
    </div>
  )
}
