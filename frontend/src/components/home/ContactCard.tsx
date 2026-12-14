import { useEffect, useState } from 'react'
import { trackClick } from '../../api/stats'
import arms from '../../assets/me-arms.png'
import armsBlink from '../../assets/me-arms-blink.png'
import thumbs from '../../assets/me-thumbs.png'
import thumbsBlink from '../../assets/me-thumbs-blink.png'
import { CV_URL, useCvAvailable } from '../../hooks/useCv'
import ContactDialog from './ContactDialog'

const EMAIL = 'andreas@kson.nu'

/** Repliker i pratbubblan. Klick på figuren bläddrar vidare. */
const LINES = [
  'Hej! Jag heter Andreas.',
  'Jag är en tvättäkta nörd.',
  'Gillar att bygga saker både digitalt och irl',
  'Förr robotceller, nu systemutveckling.',
  'Hör av dig, jag svarar snabbt!',
  'Psst... tryck på roboten i headern.',
]

const FACTS: [string, string][] = [
  ['plats', 'Stockholm'],
  ['stack', 'Java · C#/.NET · React'],
  ['gillar', 'Infra · DevOps · Linux'],
  ['bkgrnd', 'PLC och industrirobotar'],
]

export default function ContactCard() {
  const [hover, setHover] = useState(false)
  const [blink, setBlink] = useState(false)
  const [line, setLine] = useState(0)
  const [count, setCount] = useState(0)
  const [copied, setCopied] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const cv = useCvAvailable()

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

  // Skrivmaskinseffekt på aktuell replik.
  useEffect(() => {
    const id = window.setInterval(() => {
      setCount(c => {
        if (c >= LINES[line].length) window.clearInterval(id)
        return c + 1
      })
    }, 35)
    return () => window.clearInterval(id)
  }, [line])
  const typed = LINES[line].slice(0, count)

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
        <span className="contact-title">kontakt.exe</span>
        <span className="contact-status">
          <i aria-hidden="true" /> SÖKER JOBB
        </span>
      </div>

      <div className="contact-stage">
        <p className="contact-bubble" aria-live="polite">
          {typed}
          <span className="contact-caret" aria-hidden="true" />
        </p>
        <button
          type="button"
          className="contact-avatar"
          onClick={() => {
            trackClick('fun:avatar')
            setCount(0)
            setLine(l => (l + 1) % LINES.length)
          }}
          aria-label="Prata med Andreas"
        >
          <img
            src={pose}
            alt="Pixelporträtt av Andreas"
            width={192}
            height={192}
          />
          <span className="contact-shadow" aria-hidden="true" />
        </button>
      </div>

      <div className="contact-id">
        <h3>Andreas Karlsson</h3>
        <p className="muted">
          Utvecklare, backend och DevOps. Söker roller i Stockholm.
        </p>
      </div>

      <dl className="contact-facts">
        {FACTS.map(([k, v]) => (
          <div key={k}>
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
          Skicka meddelande
        </button>
        {cv && (
          <a
            className="px-btn"
            href={CV_URL}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackClick('contact:cv')}
          >
            Ladda ner CV
          </a>
        )}
        <button type="button" className="px-btn" onClick={copy}>
          {copied ? 'Kopierad!' : 'Kopiera e-post'}
        </button>
        <a
          className="px-btn"
          href="https://www.linkedin.com/in/andreas-karlsson-se/"
          onClick={() => trackClick('contact:linkedin')}
        >
          LinkedIn
        </a>
        <a
          className="px-btn"
          href="https://github.com/nollable"
          onClick={() => trackClick('contact:github')}
        >
          GitHub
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
