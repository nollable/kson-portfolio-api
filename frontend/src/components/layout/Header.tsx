import KonamiBot from './KonamiBot'
import { Link } from 'react-router'
import { trackClick } from '../../api/stats'

interface HeaderProps {
  onTerminal: () => void
}

export default function Header({ onTerminal }: HeaderProps) {
  return (
    <header className="site-header">
      <nav className="container">
        <Link to="/" className="brand">
          kson.nu<span>_</span>
        </Link>
        <KonamiBot />
        <div className="nav-links">
          <a href="/#projekt">Projekt</a>
          <a href="/#homelab">Homelab</a>
          <a href="/#om">Om mig</a>
          <a href="/#kontakt">Kontakt</a>
          <button type="button" className="term-btn" onClick={() => { trackClick('header:terminal'); onTerminal() }}>
            &gt;_ Terminal
          </button>
        </div>
      </nav>
    </header>
  )
}
