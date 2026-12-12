import { trackClick } from '../../api/stats'

export default function Hero() {
  return (
    <section className="hero">
      <div className="pills">
        <span className="pill accent">● Öppen för jobb</span>
        <span className="pill">Självhostat · Stockholm</span>
      </div>
      <h1>
        Den här sidan körs på en Raspberry Pi hemma hos mig. Dra gärna ur
        sladden nedan och se vad som händer.
      </h1>
      <p className="lead">
        Utvecklare som skriver Java, C#/.NET och React, med extra intresse för
        där koden möter driften: Linux, containrar, CI/CD och egen
        infrastruktur. Bakgrund i automation och industrirobotar, och självlärd
        i det mesta jag pysslar med på fritiden. Allt du ser här körs hemma,
        live.
      </p>
      <div className="actions">
        <a href="#projekt" className="btn primary" onClick={() => trackClick('hero:projects')}>
          Projekt
        </a>
        <a href="https://github.com/nollable" className="btn ghost" onClick={() => trackClick('hero:github')}>
          GitHub
        </a>
      </div>
    </section>
  )
}
