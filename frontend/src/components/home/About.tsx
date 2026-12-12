import ContactCard from './ContactCard'

/** Vägen hit, äldst först. Sista punkten är "nu" och blinkar. */
const TIMELINE: { when: string; title: string; text: string }[] = [
  {
    when: 'uppväxt',
    title: 'Skruvade på allt med motor',
    text: 'Mopeder, bilar och motorcyklar. Ville alltid veta varför något gick sönder.',
  },
  {
    when: 'automation',
    title: 'PLC och industrirobotar',
    text: 'Programmerade ABB- och Omron-robotar till lager och fordonsindustri.',
  },
  {
    when: 'maj 2026',
    title: 'Java fullstack, YH Akademin',
    text: 'Examen plus LIA på Hockeyfy (React/TS) och Recye (React Native, Python).',
  },
  {
    when: 'nu',
    title: 'C#/.NET, homelab och kson.nu',
    text: 'Läser .NET på Lexicon och flyttar homelabbet till k3s på två Pi-noder.',
  },
]

const OFFLINE = [
  'MC: ESP32-elsystem till en Suzuki från -78',
  '3D-printing, 3D CAD',
  'Lokala AI-modeller på eget grafikkort',
  'Gymmet, helst en gång om dagen',
]

export default function About() {
  return (
    <section id="om" className="about">
      <div className="about-text">
        <span className="eyebrow">03 / Om mig</span>
        <h2>Från robotceller till backend</h2>
        <p>
          Jag har alltid behövt förstå hur saker fungerar. Som liten var det
          mopeder som gick över till motorcyklar, sen blev det PLC-system och
          industrirobotar. Det var där jag fastnade på riktigt: känslan när kod
          jag skrivit får något fysiskt att röra sig.
        </p>
        <p>
          Steget till mjukvara kändes naturligt. I dag skriver jag Java, C#/.NET
          och React, men roligast tycker jag det är där koden möter driften.
          Linux, containrar, CI/CD och egen hårdvara. Därför körs allt du ser
          här hemma hos mig, på servrar i ett rack jag printat själv.
        </p>
        <p>
          Jag lär mig bäst genom att bygga sånt jag själv har nytta av. Och när
          något inte funkar tar jag isär det tills jag fattar varför.
        </p>

        <ol className="timeline">
          {TIMELINE.map((t, i) => (
            <li
              key={t.title}
              className={i === TIMELINE.length - 1 ? 'is-now' : undefined}
            >
              <span className="timeline-when">{t.when}</span>
              <strong>{t.title}</strong>
              <span className="timeline-text">{t.text}</span>
            </li>
          ))}
        </ol>

        <div className="offline">
          <span className="offline-label">när jag inte kodar</span>
          <ul>
            {OFFLINE.map(o => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </div>
      </div>
      <ContactCard />
    </section>
  )
}
