import ContactCard from './ContactCard'
import { useTranslation } from 'react-i18next'

/** Vägen hit, äldst först. Sista punkten är "nu" och blinkar. */
const TIMELINE = ['childhood', 'automation', 'school', 'now'] as const

const OFFLINE = ['motorcycle', 'printing', 'ai', 'gym', 'bikes'] as const

export default function About() {
  const { t } = useTranslation()
  return (
    <section id="om" className="about">
      <div className="about-text">
        <span className="eyebrow">{t('about.eyebrow')}</span>
        <h2>{t('about.heading')}</h2>
        <p>{t('about.p1')}</p>
        <p>{t('about.p2')}</p>
        <p>{t('about.p3')}</p>

        <ol className="timeline">
          {TIMELINE.map((id, i) => (
            <li
              key={id}
              className={i === TIMELINE.length - 1 ? 'is-now' : undefined}
            >
              <span className="timeline-when">{t(`about.timeline.${id}.when`)}</span>
              <strong>{t(`about.timeline.${id}.title`)}</strong>
              <span className="timeline-text">{t(`about.timeline.${id}.text`)}</span>
            </li>
          ))}
        </ol>

        <div className="offline">
          <span className="offline-label">{t('about.offlineLabel')}</span>
          <ul>
            {OFFLINE.map(o => (
              <li key={o}>{t(`about.offline.${o}`)}</li>
            ))}
          </ul>
        </div>
      </div>
      <ContactCard />
    </section>
  )
}
