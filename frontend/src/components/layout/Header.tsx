import KonamiBot from './KonamiBot'
import SectionLink from './SectionLink'
import { Link, NavLink } from 'react-router'
import { trackClick } from '../../api/stats'
import { useTranslation } from 'react-i18next'
import { useFeatures } from '../../site/features'
import { useRobots, useSections } from '../../site/sections'

interface HeaderProps {
  onTerminal: () => void
}

export default function Header({ onTerminal }: HeaderProps) {
  const { t, i18n } = useTranslation()
  const features = useFeatures()
  const robots = useRobots()
  const sections = useSections()
  // Knappen visar språket man byter till.
  const other = i18n.language === 'sv' ? 'en' : 'sv'
  return (
    <header className="site-header">
      <nav className="container">
        <Link viewTransition to="/" className="brand">
          kson.nu<span>_</span>
        </Link>
        {robots && <KonamiBot />}
        <div className="nav-links">
          {sections.includes('projekt') && <SectionLink id="projekt">{t('header.projects')}</SectionLink>}
          {sections.includes('homelab') && <SectionLink id="homelab">Homelab</SectionLink>}
          {sections.includes('om') && (
            <>
              <SectionLink id="om">{t('header.about')}</SectionLink>
              {/* Kontaktkortet ligger i Om mig. */}
              <SectionLink id="kontakt">{t('header.contact')}</SectionLink>
            </>
          )}
          {features.mc && <NavLink viewTransition to="/mc" onClick={() => trackClick('nav:mc')}>{t('header.mc')}</NavLink>}
          {features.terminal && (
            <button type="button" className="term-btn" onClick={() => { trackClick('header:terminal'); onTerminal() }}>
              &gt;_ Terminal
            </button>
          )}
          <button
            type="button"
            className="lang-btn"
            lang={other}
            aria-label={t('header.language')}
            title={t('header.language')}
            onClick={() => { trackClick(`nav:lang:${other}`); void i18n.changeLanguage(other) }}
          >
            {other.toUpperCase()}
          </button>
        </div>
      </nav>
    </header>
  )
}
