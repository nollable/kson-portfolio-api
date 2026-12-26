import { type KeyboardEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../api/stats'
import Reveal from '../Reveal'
import { cvUrl, useCvLanguages } from '../../hooks/useCv'

/**
 * CV-knappen. Finns CV:t på båda språken får besökaren välja först, oavsett vilket språk sidan visas på.
 * Finns bara ett öppnas det direkt, och finns inget visas ingen knapp.
 */
export default function CvButton() {
  const { t } = useTranslation()
  const languages = useCvLanguages()
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  if (languages.length === 0) return null

  const link = (language: 'sv' | 'en', text: string) => (
    <a
      key={language}
      className="px-btn"
      href={cvUrl(language)}
      target="_blank"
      rel="noreferrer"
      onClick={() => {
        trackClick('contact:cv')
        setOpen(false)
      }}
    >
      {text}
    </a>
  )

  if (languages.length === 1) return link(languages[0], t('contact.cv'))

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== 'Escape') return
    setOpen(false)
    button.current?.focus()
  }

  return (
    <>
      <button
        type="button"
        ref={button}
        className="px-btn"
        aria-expanded={open}
        aria-controls="cv-pick"
        onClick={() => setOpen(!open)}
      >
        {t('contact.cv')}
      </button>
      <Reveal open={open} className="cv-reveal">
        <div id="cv-pick" className="cv-pick" role="group" aria-label={t('contact.cvPick')} onKeyDown={onKeyDown}>
          {languages.map(l => link(l, t(l === 'sv' ? 'contact.cvSv' : 'contact.cvEn')))}
        </div>
      </Reveal>
    </>
  )
}
