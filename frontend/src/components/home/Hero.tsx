export default function Hero() {
  return (
    <section className="hero">
      <div className="pills">
        <span className="pill accent">● Öppen för jobb</span>
        <span className="pill">Självhostat · Stockholm</span>
      </div>
      <h1>Hej, jag heter Andreas. Jag bygger backend och kör den på egen hårdvara.</h1>
      <p className="lead">Java och Spring Boot, med en bakgrund inom automation och industrirobotar. Allt på den här sidan körs på en Raspberry Pi 5 hemma, och kartan nedan visar läget live.</p>
      <div className="actions">
        <a href="#projekt" className="btn primary">Se projekten</a>
        <a href="https://github.com/nollable" className="btn ghost">GitHub</a>
      </div>
    </section>
  );
}
