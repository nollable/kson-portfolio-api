import { trackClick } from '../../api/stats'
import { useTranslation } from 'react-i18next'
import { ADMIN_DOT } from '../../hooks/useAdminShortcut'
import { useSections } from '../../site/sections'
import { useSituation } from '../../site/situation'

export default function Hero() {
  const { t } = useTranslation()
  const { label } = useSituation()
  const title = t('hero.title').trimEnd()
  const showsProjects = useSections().includes('projekt')
  return (
    <section className="hero">
      <div className="pills">
        <span className="pill accent">● {label}</span>
        <span className="pill">{t('hero.selfHosted')}</span>
      </div>
      <h1>
        {title.endsWith('.') ? <>{title.slice(0, -1)}<span {...ADMIN_DOT}>.</span></> : title}
      </h1>
      <p className="lead">
        {t('hero.lead')}
      </p>
      <div className="actions">
        {showsProjects && (
          <a href="#projekt" className="btn primary" onClick={() => trackClick('hero:projects')}>
            {t('hero.projects')}
          </a>
        )}
        <a href="https://github.com/nollable" className="btn ghost" onClick={() => trackClick('hero:github')}>
          {t('hero.github')}
        </a>
      </div>
    </section>
  )
}
