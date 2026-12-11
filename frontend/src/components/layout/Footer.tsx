import { triggerKonami } from '../../fx/konami'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <span>kson.nu · React + Spring Boot</span>
        <span className="px">Körs på en Raspberry Pi 5 bakom Cloudflare Tunnel</span>
        <button type="button" className="konami" onClick={triggerKonami} aria-label="Konami-kod: robotarmen">{'\u2191\u2191\u2193\u2193\u2190\u2192\u2190\u2192BA'}</button>
      </div>
    </footer>
  )
}
