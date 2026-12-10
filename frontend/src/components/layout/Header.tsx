import { Link } from 'react-router'

export default function Header() {
  return (
    <header className="site-header">
      <nav className="container">
        <Link to="/" className="brand">kson.nu<span>_</span></Link>
        <div className="nav-links">
          <a href="/#projekt">Projekt</a>
          <a href="/#homelab">Homelab</a>
          <a href="/#om">Om mig</a>
          <a href="/#kontakt">Kontakt</a>
        </div>
      </nav>
    </header>
  )
}
