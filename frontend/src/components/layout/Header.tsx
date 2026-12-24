import KonamiBot from './KonamiBot'
import { Link } from 'react-router'
import { trackClick } from '../../api/stats'
import { useTranslation } from 'react-i18next'

interface HeaderProps {
  onTerminal: () => void
}

export default function Header({ onTerminal }: HeaderProps) {
  const { t, i18n } = useTranslation()
  // Knappen visar språket man byter till.
  const other = i18n.language === 'sv' ? 'en' : 'sv'
  return (
    <header className="site-header">
      <nav className="container">
        <Link to="/" className="brand">
          kson.nu<span>_</span>
        </Link>
        <KonamiBot />
        <div className="nav-links">
          <a href="/#projekt">{t('header.projects')}</a>
          <a href="/#homelab">Homelab</a>
          <a href="/#om">{t('header.about')}</a>
          <a href="/#kontakt">{t('header.contact')}</a>
          <button type="button" className="term-btn" onClick={() => { trackClick('header:terminal'); onTerminal() }}>
            &gt;_ Terminal
          </button>
          <button
            type="button"
            className="lang-btn"
            lang={other}
            aria-label={t('header.language')}
            title={t('header.language')}
            onClick={() => void i18n.changeLanguage(other)}
          >
            {other.toUpperCase()}
          </button>
        </div>
      </nav>
    </header>
  )
}
