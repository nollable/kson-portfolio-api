import { useEffect, useState } from 'react'
import { trackClick } from '../../api/stats'
import arms from '../../assets/me-arms.png'
import armsBlink from '../../assets/me-arms-blink.png'
import thumbs from '../../assets/me-thumbs.png'
import thumbsBlink from '../../assets/me-thumbs-blink.png'
import ContactDialog from './ContactDialog'
import CvButton from './CvButton'
import { contactLines } from './contactLines'
import { useTranslation } from 'react-i18next'
import { useLists } from '../../site/lists'
import { useRobots } from '../../site/sections'
import { useSituation } from '../../site/situation'
import { pick } from '../../site/translated'

const EMAIL = 'andreas@kson.nu'

export default function ContactCard() {
  const { t, i18n } = useTranslation()
  const lines = contactLines(useLists().lines, useRobots())
  const situation = useSituation()
  const [hover, setHover] = useState(false)
  const [blink, setBlink] = useState(false)
  const [line, setLine] = useState(0)
  const [count, setCount] = useState(0)
  const [copied, setCopied] = useState(false)
  const [formOpen, setFormOpen] = useState(false)

  // Blinka med slumpat intervall, som en riktig människa.
  useEffect(() => {
    let t: number
    const loop = () => {
      t = window.setTimeout(
        () => {
          setBlink(true)
          window.setTimeout(() => setBlink(false), 140)
          loop()
        },
        2200 + Math.random() * 3000
      )
    }
    loop()
    return () => window.clearTimeout(t)
  }, [])

  // Alla repliker kan vara borttagna i admin. Då finns ingen pratbubbla.
  const text = lines.length > 0 ? pick(lines[line % lines.length], i18n.language) : ''
  const facts = [
    [t('contact.facts.location'), t('contact.facts.locationValue')],
    [t('contact.facts.stack'), t('contact.facts.stackValue')],
    [t('contact.facts.likes'), t('contact.facts.likesValue')],
    [t('contact.facts.background'), t('contact.facts.backgroundValue')],
  ]

  // Skrivmaskinseffekt på aktuell replik. Börjar om vid varje klick (line), även när nästa replik är likadan.
  useEffect(() => {
    const id = window.setInterval(() => {
      setCount(c => {
        if (c >= text.length) window.clearInterval(id)
        return c + 1
      })
    }, 35)
    return () => window.clearInterval(id)
  }, [text, line])
  const typed = text.slice(0, count)

  const pose = hover ? (blink ? thumbsBlink : thumbs) : blink ? armsBlink : arms

  const copy = async () => {
    trackClick('contact:copy-email')
    try {
      await navigator.clipboard.writeText(EMAIL)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      window.location.href = `mailto:${EMAIL}`
    }
  }

  return (
    <div
      id="kontakt"
      className={`contact${hover ? ' is-hover' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
    >
      <div className="contact-bar">
        <span className="contact-title">{t('contact.title')}</span>
        <span className="contact-status">
          <i aria-hidden="true" /> {situation.label}
        </span>
      </div>

      <div className="contact-stage">
        {lines.length > 0 && (
          <p className="contact-bubble" aria-live="polite">
            {typed}
            <span className="contact-caret" aria-hidden="true" />
          </p>
        )}
        <button
          type="button"
          className="contact-avatar"
          onClick={() => {
            trackClick('fun:avatar')
            setCount(0)
            setLine(l => l + 1)
          }}
          aria-label={t('contact.talk')}
        >
          <img
            src={pose}
            alt={t('contact.portrait')}
            width={192}
            height={192}
          />
          <span className="contact-shadow" aria-hidden="true" />
        </button>
      </div>

      <div className="contact-id">
        <h3>{t('contact.name')}</h3>
        <p className="muted">
          {t('contact.intro')} {situation.line}
        </p>
      </div>

      <dl className="contact-facts">
        {facts.map(([k, v], i) => (
          <div key={i}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="contact-actions">
        <button
          type="button"
          className="px-btn primary"
          onClick={() => {
            trackClick('contact:form')
            setFormOpen(true)
          }}
        >
          {t('contact.send')}
        </button>
        <CvButton />
        <button type="button" className="px-btn" onClick={copy}>
          {copied ? t('contact.copied') : t('contact.copyEmail')}
        </button>
        <a
          className="px-btn"
          href="https://www.linkedin.com/in/andreas-karlsson-se/"
          onClick={() => trackClick('contact:linkedin')}
        >
          {t('contact.linkedin')}
        </a>
        <a
          className="px-btn"
          href="https://github.com/nollable"
          onClick={() => trackClick('contact:github')}
        >
          {t('contact.github')}
        </a>
      </div>
      <ContactDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        directEmail={EMAIL}
      />
    </div>
  )
}
