export default function About() {
  return (
    <section id="om" className="about">
      <div className="about-text">
        <span className="eyebrow">03 / Om mig</span>
        <h2>Från robotceller till backend</h2>
        <p>
          Innan jag blev utvecklare programmerade jag PLC-system och
          industrirobotar från Siemens, ABB och Omron. Det gav mig en vana att
          tänka i flöden, felsäkerhet och hårdvara som faktiskt måste fungera.
        </p>
        <p>
          I dag bygger jag backend i Java och Spring Boot och lär mig C# och
          .NET. På fritiden driver jag min egen lilla infrastruktur: Docker,
          CI/CD, Cloudflare Tunnel och snart k3s.
        </p>
      </div>
      <div id="kontakt" className="contact">
        <span className="eyebrow">Kontakt</span>
        <p className="muted">
          Söker roller inom backend och DevOps i Stockholm.
        </p>
        <a href="https://github.com/nollable">github.com/nollable</a>
        <a href="https://www.linkedin.com/in/andreas-karlsson-se/">LinkedIn</a>
        <a href="mailto:Andreas.Karlsson.89@hotmail.com">E-post</a>
      </div>
    </section>
  )
}
