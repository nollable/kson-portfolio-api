import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../api/stats'
import { cvUrl, useCvLanguages, useCvLoading } from '../../hooks/useCv'
import { useClothes, useOutfit } from '../../site/figure'
import { useLists } from '../../site/lists'
import { useSections } from '../../site/sections'
import { useSituation } from '../../site/situation'
import { pick } from '../../site/translated'
import Figure from '../home/Figure'
import './MiniCv.css'

interface MiniCvProps {
  open: boolean
  onClose: () => void
}

const FACTS = [
  ['contact.facts.location', 'contact.facts.locationValue'],
  ['contact.facts.stack', 'contact.facts.stackValue'],
  ['contact.facts.background', 'contact.facts.backgroundValue'],
] as const

/**
 * Ett litet låtsas-CV på ett pixligt papper, med en knapp till det riktiga. Allt som står här kommer från
 * kontaktkortet och tidslinjen, så att det följer med när de ändras i admin.
 */
export default function MiniCv({ open, onClose }: MiniCvProps) {
  const { t, i18n } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const situation = useSituation()
  const { timeline } = useLists()
  const outfit = useOutfit(useClothes())
  const languages = useCvLanguages()
  const loading = useCvLoading()
  const showsContact = useSections().includes('om')
  const wanted = i18n.language === 'en' ? 'en' : 'sv'
  // Finns CV:t bara på det andra språket är det bättre än inget, men då säger knappen det.
  const language = languages.includes(wanted) ? wanted : languages[0]

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="cf-dialog mini-cv"
      aria-labelledby="mini-cv-name"
      onClose={onClose}
      onClick={(e) => {
        // Klick på bakgrunden (utanför papperet) stänger.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="mini-cv-paper">
        <button type="button" className="mini-cv-close" aria-label={t('common.close')} onClick={onClose}>{'✕'}</button>
        <div className="mini-cv-head">
          <span className="mini-cv-photo">
            <Figure pose="thumbs" outfit={outfit} size={64} alt="" />
          </span>
          <div>
            <h2 id="mini-cv-name">{t('contact.name')}</h2>
            <p>{t('contact.intro')}</p>
            <p className="mini-cv-status">{situation.label}</p>
          </div>
        </div>
        <dl className="mini-cv-facts">
          {FACTS.map(([label, value]) => (
            <div key={label}>
              <dt>{t(label)}</dt>
              <dd>{t(value)}</dd>
            </div>
          ))}
        </dl>
        {timeline.length > 0 && (
          <ul className="mini-cv-timeline">
            {/* Nyast först, som i ett CV. */}
            {timeline.toReversed().map((item, i) => (
              <li key={i}>
                <span>{pick(item.when, i18n.language)}</span>
                <strong>{pick(item.title, i18n.language)}</strong>
              </li>
            ))}
          </ul>
        )}
        {language ? (
          <a
            className="px-btn primary"
            href={cvUrl(language)}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackClick('contact:cv')}
          >
            {t('decor.cvOpen')}
            {language !== wanted && ` (${t(language === 'sv' ? 'contact.cvSv' : 'contact.cvEn')})`}
          </a>
        ) : loading ? (
          <p className="mini-cv-missing">{t('decor.cvLoading')}</p>
        ) : (
          <>
            <p className="mini-cv-missing">{t('decor.cvMissing')}</p>
            {showsContact && <a className="px-btn primary" href="#kontakt" onClick={onClose}>{t('header.contact')}</a>}
          </>
        )}
      </div>
    </dialog>
  )
}
