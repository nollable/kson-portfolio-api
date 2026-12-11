import { triggerKonami } from '../../fx/konami'
import { Link } from 'react-router'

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
        <div className="nav-links">
          <a href="/#projekt">Projekt</a>
          <a href="/#homelab">Homelab</a>
          <a href="/#om">Om mig</a>
          <a href="/#kontakt">Kontakt</a>
          <button type="button" className="term-btn" onClick={onTerminal}>
            &gt;_ Terminal
          </button>
          <button
            type="button"
            className="konami"
            onClick={triggerKonami}
            aria-label="Konami-kod: robotarmen"
          >
            {'\u2191\u2191\u2193\u2193\u2190\u2192\u2190\u2192BA'}
          </button>
        </div>
      </nav>
    </header>
  )
}
