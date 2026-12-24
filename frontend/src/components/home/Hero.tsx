import { trackClick } from '../../api/stats'
import { useTranslation } from 'react-i18next'

export default function Hero() {
  const { t } = useTranslation()
  return (
    <section className="hero">
      <div className="pills">
        <span className="pill accent">{t('hero.openToWork')}</span>
        <span className="pill">{t('hero.selfHosted')}</span>
      </div>
      <h1>
        {t('hero.title')}
      </h1>
      <p className="lead">
        {t('hero.lead')}
      </p>
      <div className="actions">
        <a href="#projekt" className="btn primary" onClick={() => trackClick('hero:projects')}>
          {t('header.projects')}
        </a>
        <a href="https://github.com/nollable" className="btn ghost" onClick={() => trackClick('hero:github')}>
          GitHub
        </a>
      </div>
    </section>
  )
}
