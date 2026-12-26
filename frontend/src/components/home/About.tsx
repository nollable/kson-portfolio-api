import ContactCard from './ContactCard'
import SectionEyebrow from './SectionEyebrow'
import { useTranslation } from 'react-i18next'
import { useLists } from '../../site/lists'
import { pick } from '../../site/translated'

export default function About() {
  const { t, i18n } = useTranslation()
  const { timeline, offline } = useLists()
  return (
    <section id="om" className="about">
      <div className="about-text">
        <SectionEyebrow id="om">{t('about.eyebrow')}</SectionEyebrow>
        <h2>{t('about.heading')}</h2>
        <p>{t('about.p1')}</p>
        <p>{t('about.p2')}</p>
        <p>{t('about.p3')}</p>

        {/* Vägen hit, äldst först. Sista punkten är "nu" och blinkar. */}
        {timeline.length > 0 && (
          <ol className="timeline">
            {timeline.map((item, i) => (
              <li key={i} className={i === timeline.length - 1 ? 'is-now' : undefined}>
                <span className="timeline-when">{pick(item.when, i18n.language)}</span>
                <strong>{pick(item.title, i18n.language)}</strong>
                <span className="timeline-text">{pick(item.text, i18n.language)}</span>
              </li>
            ))}
          </ol>
        )}

        {offline.length > 0 && (
          <div className="offline">
            <span className="offline-label">{t('about.offlineLabel')}</span>
            <ul>
              {offline.map((text, i) => <li key={i}>{pick(text, i18n.language)}</li>)}
            </ul>
          </div>
        )}
      </div>
      <ContactCard />
    </section>
  )
}
