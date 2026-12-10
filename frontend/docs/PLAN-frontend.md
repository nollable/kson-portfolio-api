# PLAN: kson.nu-frontenden (rad 1–3 i mockupen)

Mål: landningssidan från mockupen med riktig data. Layout, nätverkskartan och homelab-korten.
Robotarm, terminal, överklockning, minispel, deploy-tidslinje och besöksräknare kommer i en senare plan.

## Hur du kör

**Terminaler som ska vara igång**

1. Postgres: `docker start portfolio-db`
2. API:t i IntelliJ (port 8080)
3. `cd C:\dev\kson-portfolio-api\frontend` och sedan `npm run dev` (öppna http://localhost:5173)
4. aider: `cd C:\dev\kson-portfolio-api\frontend` och sedan `aider`

aider ska startas **från `frontend/`**. Då används `frontend/.aider.conf.yml`, som kör `npm run build`
efter varje ändring (TypeScript-kontroll), alltid läser `docs/AGENTS-frontend.md` och bara ser frontend-filerna.
aider tolkar alltid sökvägar från repo-roten, därför börjar alla `/add`- och `/read-only`-rader med `frontend/`.
Klistra in `/add`- och `/read-only`-raderna **en i taget** och tryck Enter efter varje.

**Prompten är flera rader.** Skriv `{` och tryck Enter, klistra in prompten, tryck Enter, skriv `}` och tryck Enter.
Annars skickar aider varje rad som ett eget meddelande.

Skriv aldrig PowerShell-kommandon i aider. Allt du skriver där går till modellen.

**Före varje task, i aider:**

```
/drop
/clear
/model ollama_chat/<modellen tasken anger>
```

Sedan `/add`- och `/read-only`-raderna från tasken, en rad i taget, och sist prompten.

**Efter varje task:**

1. Kolla att aider skrev "Applied edit" och att `npm run build` blev grönt.
2. Kolla "Klart när" i webbläsaren.
3. Committa i en vanlig terminal (inte i aider):
   ```
   cd C:\dev\kson-portfolio-api
   git add frontend
   git commit -m "<meddelandet tasken anger>"
   ```
4. Gick det fel: `/undo` i aider, klistra in felet och be den rätta **endast** det. Fastnar den två gånger:
   kör `git diff > frontend\docs\stuck.diff` och ta med den och felet till Claude.

**Givna filer (skrivna i förväg, ska inte ändras av modellen):**
`src/index.css`, `src/main.tsx`, `src/api/*`, `src/components/map/topology.ts`, `src/components/map/sprites.tsx`,
`src/components/homelab/gaugeMath.ts`, `docs/AGENTS-frontend.md`, `docs/homelab-summary.example.json`.

---

## F00 · Förberedelser (du, ingen modell)

```
cd C:\dev\kson-portfolio-api
git switch -c feature/frontend-design
cd frontend
npm install
npm run build
```

`npm install` hämtar de självhostade typsnitten (Inter, Space Grotesk, Silkscreen).
Bygget ska bli grönt innan du startar. Sidan ser lite trasig ut nu (gamla klasser), det är väntat.

Valfritt men bra: hämta ett riktigt svar från ditt API och jämför med exempelfilen.

```
curl.exe -s http://localhost:8080/api/homelab/summary
```

Om fälten skiljer sig från `docs/homelab-summary.example.json`, säg till Claude innan F05.

```
git add -A
git commit -m "Frontend: givna filer för designen (tokens, karta, mätare, aider-config, plan)"
```

---

## F01 · Header, footer och sidlayout

**Modell:** `gemma4:12b`

```
/add frontend/src/components/layout/Header.tsx frontend/src/components/layout/Footer.tsx frontend/src/pages/HomePage.tsx frontend/src/App.tsx
/read-only frontend/src/index.css
```

**Prompt:**

```
Create frontend/src/components/layout/Header.tsx, frontend/src/components/layout/Footer.tsx and frontend/src/pages/HomePage.tsx,
and REPLACE the whole content of frontend/src/App.tsx. Use exactly the markup below.

frontend/src/components/layout/Header.tsx (default export Header, import Link from 'react-router'):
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

frontend/src/components/layout/Footer.tsx (default export Footer):
<footer className="site-footer">
  <div className="container">
    <span>kson.nu · React + Spring Boot</span>
    <span className="px">Körs på en Raspberry Pi 5 bakom Cloudflare Tunnel</span>
  </div>
</footer>

frontend/src/pages/HomePage.tsx (default export HomePage). It imports ProjectsPage from './ProjectsPage' for now:
<div className="container">
  <ProjectsPage />
</div>

frontend/src/App.tsx, full new content:
import { Route, Routes } from 'react-router'
import Header from './components/layout/Header'
import Footer from './components/layout/Footer'
import HomePage from './pages/HomePage'
import ProjectPage from './pages/ProjectPage'

export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/projects/:slug" element={<div className="container"><ProjectPage /></div>} />
          <Route path="*" element={<p className="container">Sidan finns inte.</p>} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
```

**Klart när:** bygget är grönt. Sidan har mörk bakgrund, `kson.nu_` i pixelfont uppe till vänster med fyra länkar till höger,
projektlistan i mitten och footern längst ner med en tunn linje ovanför.
**Commit:** `Frontend: header, footer och sidlayout`

---

## F02 · Hero

**Modell:** `gemma4:12b`

```
/add frontend/src/components/home/Hero.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/index.css
```

**Prompt:**

```
Create frontend/src/components/home/Hero.tsx (default export Hero) with exactly this markup:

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

Then edit frontend/src/pages/HomePage.tsx: import Hero and render <Hero /> as the FIRST child inside the container div,
above <ProjectsPage />. Keep everything else.
```

**Klart när:** stor rubrik, två piller ovanför (det gröna "Öppen för jobb"), två knappar under. Knappen "Se projekten" är grön.
**Commit:** `Frontend: hero`

---

## F03 · Projektsektionen med kort

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/home/ProjectCard.tsx frontend/src/components/home/ProjectsSection.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/index.css frontend/src/api/types.ts frontend/src/api/client.ts frontend/src/pages/ProjectsPage.tsx
```

**Prompt:**

```
Create two components and use them in HomePage.

1) frontend/src/components/home/ProjectCard.tsx, default export ProjectCard, props interface ProjectCardProps { project: Project }.
- Badge from project.status:
  ACTIVE -> text "Live", className "badge live"
  IN_PROGRESS -> text "Pågår", className "badge progress"
  ARCHIVED -> text "Arkiverad", className "badge archived"
  Use a const Record<ProjectStatus, { text: string; className: string }>.
- Link at the bottom: if project.demoUrl -> { href: demoUrl, text: "Besök sidan →" };
  else if project.repoUrl -> { href: repoUrl, text: "Koden på GitHub →" }; else no link.
- Markup, exactly:
<article className={project.featured ? 'card featured' : 'card'}>
  {project.imageUrl
    ? <img className="card-image" src={project.imageUrl} alt={`Skärmdump av ${project.title}`} loading="lazy" />
    : <div className="card-image-empty">Skärmdump saknas</div>}
  <div className="card-body">
    <div className="card-title-row">
      <h3><Link to={`/projects/${project.slug}`}>{project.title}</Link></h3>
      <span className={badge.className}>{badge.text}</span>
    </div>
    <p className="card-text">{project.summary}</p>
    <ul className="tags">
      {project.techStack.map((t) => <li key={t}>{t}</li>)}
    </ul>
    {link && <a className="card-link" href={link.href}>{link.text}</a>}
  </div>
</article>

2) frontend/src/components/home/ProjectsSection.tsx, default export ProjectsSection, no props.
- Fetch like frontend/src/pages/ProjectsPage.tsx does: useQuery({ queryKey: ['projects'], queryFn: getProjects }).
- Markup, exactly:
<section id="projekt" className="section">
  <div className="section-head">
    <div>
      <span className="eyebrow">01 / Projekt</span>
      <h2>Saker jag har byggt</h2>
    </div>
  </div>
  {content}
</section>
- content is:
  pending: <p className="muted">Laddar projekt...</p>
  error:   <p className="error">Kunde inte hämta projekt: {error.message}</p>
  empty:   <p className="muted">Inga projekt ännu.</p>
  else:    <div className="grid-cards">{data.map((p) => <ProjectCard key={p.slug} project={p} />)}</div>

3) frontend/src/pages/HomePage.tsx: replace <ProjectsPage /> with <ProjectsSection /> and remove the ProjectsPage import.
```

**Klart när:** projekten visas som kort i ett rutnät med "Skärmdump saknas"-ruta, titel, badge, text och taggar.
Ett projekt med `featured: true` har grön ram. Klick på titeln öppnar projektsidan.
**Efter:** `git rm frontend/src/pages/ProjectsPage.tsx` (används inte längre).
**Commit:** `Frontend: projektkort med bild, badge och länk`

---

## F04 · Om mig och kontakt

**Modell:** `gemma4:12b`

```
/add frontend/src/components/home/About.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/index.css
```

**Prompt:**

```
Create frontend/src/components/home/About.tsx (default export About) with exactly this markup:

<section id="om" className="about">
  <div className="about-text">
    <span className="eyebrow">03 / Om mig</span>
    <h2>Från robotceller till backend</h2>
    <p>Innan jag blev utvecklare programmerade jag PLC-system och industrirobotar från Siemens, ABB och Omron. Det gav mig en vana att tänka i flöden, felsäkerhet och hårdvara som faktiskt måste fungera.</p>
    <p>I dag bygger jag backend i Java och Spring Boot och lär mig C# och .NET. På fritiden driver jag min egen lilla infrastruktur: Docker, CI/CD, Cloudflare Tunnel och snart k3s.</p>
  </div>
  <div id="kontakt" className="contact">
    <span className="eyebrow">Kontakt</span>
    <p className="muted">Söker roller inom backend och DevOps i Stockholm.</p>
    <a href="https://github.com/nollable">github.com/nollable</a>
    <a href="LINKEDIN_URL">LinkedIn</a>
    <a href="mailto:EMAIL_ADDRESS">E-post</a>
  </div>
</section>

Then edit frontend/src/pages/HomePage.tsx: import About and render <About /> as the LAST child inside the container div. Keep everything else.
```

**Efter:** byt själv `LINKEDIN_URL` och `EMAIL_ADDRESS` i `About.tsx` mot dina riktiga.
**Klart när:** två kolumner på bred skärm (text till vänster, kontaktkort till höger), en kolumn på smal.
**Commit:** `Frontend: om mig och kontakt`

---

## F05 · Homelab-hook och mätare

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/hooks/useHomelab.ts frontend/src/components/homelab/Gauge.tsx
/read-only frontend/src/index.css frontend/src/api/client.ts frontend/src/api/types.ts frontend/src/components/homelab/gaugeMath.ts
```

**Prompt:**

```
1) Create frontend/src/hooks/useHomelab.ts with a named export:
export function useHomelab() {
  return useQuery({ queryKey: ['homelab'], queryFn: getHomelabSummary, refetchInterval: 30_000 })
}
Import useQuery from '@tanstack/react-query' and getHomelabSummary from '../api/client'.

2) Create frontend/src/components/homelab/Gauge.tsx, default export Gauge,
props interface GaugeProps { label: string; value: string; percent: number | null }.
Import GAUGE_PATH, gaugeDash and gaugeColor from './gaugeMath'. Markup, exactly:
<div className="gauge">
  <svg viewBox="0 0 96 56" aria-hidden="true">
    <path className="gauge-bg" d={GAUGE_PATH} />
    <path className="gauge-val" d={GAUGE_PATH} style={{ strokeDasharray: gaugeDash(percent), stroke: gaugeColor(percent ?? 0) }} />
  </svg>
  <span className="gauge-value">{value}</span>
  <span className="gauge-label">{label}</span>
</div>
```

**Klart när:** bygget är grönt. Inget syns ännu, filerna används i F06.
**Commit:** `Frontend: useHomelab och Gauge`

---

## F06 · Maskinkort

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/homelab/MachineCard.tsx
/read-only frontend/src/index.css frontend/src/api/types.ts frontend/src/components/homelab/gaugeMath.ts frontend/src/components/homelab/Gauge.tsx frontend/src/components/map/topology.ts frontend/docs/homelab-summary.example.json
```

**Prompt:**

```
{Create frontend/src/components/homelab/MachineCard.tsx, default export MachineCard,
props interface MachineCardProps { node: HomelabNode; status: Status; statusText: string }.
Import type Status and the function statusClass from '../map/topology'. Import tempToPercent from './gaugeMath'.

Logic:
- const down = status !== 'online'
- pct(v: number | null) returns '–' if v is null, else `${Math.round(v)}%`
- gauges (array of { label, value, percent }):
  CPU:  value pct(node.cpuPercent), percent node.cpuPercent
  Temp: value node.tempC == null ? '–' : `${Math.round(node.tempC)}°`, percent tempToPercent(node.tempC)
  RAM:  value pct(node.memPercent), percent node.memPercent
  If down: every value is '–' and every percent is null.
- stats (array of { label, value }):
  Containrar: node.containersRunning == null ? '–' : String(node.containersRunning)
  Upptid: node.uptime ?? '–'
  Disk: pct(node.diskPercent)
  If down: every value is '–'.

Markup, exactly:
<div className="machine">
  <div className="machine-head">
    <div>
      <h3>{node.displayName}</h3>
      <p>{node.role}</p>
    </div>
    <span className={statusClass(status)}>{statusText}</span>
  </div>
  <div className="gauges">
    {gauges.map((g) => <Gauge key={g.label} label={g.label} value={g.value} percent={g.percent} />)}
  </div>
  <div className="stats">
    {stats.map((s) => (
      <div key={s.label} className="stat">
        <span className="stat-label">{s.label}</span>
        <span className="stat-value">{s.value}</span>
      </div>
    ))}
  </div>
</div>}
```

**Klart när:** bygget är grönt. Syns i F07.
**Commit:** `Frontend: maskinkort`

---

## F07 · Homelab-sektionen

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/homelab/HomelabSection.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/index.css frontend/src/api/types.ts frontend/src/components/map/topology.ts frontend/src/components/homelab/MachineCard.tsx frontend/src/hooks/useHomelab.ts
```

**Prompt:**

```
{1) Create frontend/src/components/homelab/HomelabSection.tsx, default export HomelabSection,
props interface HomelabSectionProps { summary: HomelabSummary | undefined; isPending: boolean; error: Error | null; sim: Simulation }.
Import type Simulation and the function cardStatus from '../map/topology'.

Markup, exactly:
<section id="homelab" className="section">
  <div className="section-head">
    <div>
      <span className="eyebrow">02 / Homelab</span>
      <h2>Maskinerna just nu</h2>
    </div>
    <span className="section-note">{note}</span>
  </div>
  {content}
</section>

- note: summary?.stale ? 'Visar senast kända värden' : 'Uppdateras var 30:e sekund'
- content:
  isPending: <p className="muted">Hämtar status från maskinerna...</p>
  error or no summary: <p className="error">Kunde inte nå homelabben just nu.</p>
  else: <div className="grid-cards">{summary.nodes.map(...)}</div>
  where each node renders:
    const s = cardStatus(node, sim)
    <MachineCard key={node.id} node={node} status={s.status} statusText={s.statusText} />

2) Edit frontend/src/pages/HomePage.tsx:
- Add at the top of the component:
  const { data, isPending, error } = useHomelab()
  const [sim] = useState<Simulation>({})
  (useState from 'react', useHomelab from '../hooks/useHomelab', type Simulation from '../components/map/topology')
- Render <HomelabSection summary={data} isPending={isPending} error={error} sim={sim} />
  between <ProjectsSection /> and <About />. Keep everything else.}
```

**Klart när:** under projekten syns "Maskinerna just nu" med ett kort per maskin som API:t returnerar, med tre mätare
och tre siffror. Når API:t inte Glances visas korten som OFFLINE med streck, det är rätt.
**Commit:** `Frontend: homelab-sektionen med riktig data`

---

## F08 · Nätverkskartan

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/map/NetworkMap.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/index.css frontend/src/components/map/topology.ts frontend/src/components/map/sprites.tsx
```

**Prompt:**

```
{1) Create frontend/src/components/map/NetworkMap.tsx, default export NetworkMap, props interface NetworkMapProps { map: MapState }.
Import { Sprite } from './sprites'. Import MAP_WIDTH, MAP_HEIGHT, PATHS, POS, statusClass and type MapState from './topology'.
const routerText = map.routerStatus === 'unknown' ? '...' : map.routerStatus.toUpperCase()

Markup, exactly:
<div className="map-wrap">
  <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label="Nätverkskarta: besökare, Cloudflare, router och homelabbens maskiner med status">
    <path className={map.internet.cableClass} d={PATHS.internet} />
    <path className={map.tunnel.cableClass} d={PATHS.tunnel} />
    {map.machines.map((m) => (
      <path key={`cable-${m.machine.id}`} className={m.link.cableClass} d={PATHS.machine(m.machine.y)} />
    ))}
    <path className={map.internet.pulseClass} style={map.internet.pulseStyle} d={PATHS.internet} />
    <path className={map.tunnel.pulseClass} style={map.tunnel.pulseStyle} d={PATHS.tunnel} />
    {map.machines.map((m) => (
      <path key={`pulse-${m.machine.id}`} className={m.link.pulseClass} style={m.link.pulseStyle} d={PATHS.machine(m.machine.y)} />
    ))}
    <text className="tun" x={186} y={160}>INTERNET</text>
    <text className="tun" x={440} y={160}>CF TUNNEL</text>
    <text className="tun lan" x={782} y={258}>LAN · PRIVAT</text>

    <Sprite kind="laptop" cx={POS.you.x} cy={POS.you.y} />
    <text className="lbl" x={POS.you.x} y={232} textAnchor="middle">Du</text>
    <text className="st" x={POS.you.x} y={250} textAnchor="middle">BESÖKARE</text>

    <Sprite kind="cloud" cx={POS.cloudflare.x} cy={POS.cloudflare.y} />
    <text className="lbl" x={POS.cloudflare.x} y={232} textAnchor="middle">Cloudflare</text>
    <text className="st" x={POS.cloudflare.x} y={250} textAnchor="middle">ONLINE</text>

    <Sprite kind="router" cx={POS.router.x} cy={POS.router.y} className={map.routerStatus === 'offline' ? 'node off' : 'node'} />
    <text className="lbl" x={POS.router.x} y={232} textAnchor="middle">Router</text>
    <text className={statusClass(map.routerStatus)} x={POS.router.x} y={250} textAnchor="middle">{routerText}</text>

    {map.machines.map((m) => (
      <g key={m.machine.id}>
        <Sprite kind="pi" cx={POS.machineX} cy={m.machine.y} className={m.status === 'offline' ? 'node off' : 'node'} />
        <text className="lbl" x={POS.machineX} y={m.machine.y + 56} textAnchor="middle">{m.machine.label}</text>
        <text className={statusClass(m.status)} x={POS.machineX} y={m.machine.y + 74} textAnchor="middle">{m.statusText}</text>
      </g>
    ))}
  </svg>
</div>

2) Edit frontend/src/pages/HomePage.tsx:
- Import deriveMap from '../components/map/topology' and NetworkMap from '../components/map/NetworkMap'.
- After the existing hooks: const map = deriveMap(data, sim)
- Render this between <Hero /> and <ProjectsSection />:
<div className="section">
  <section className="map-card" aria-labelledby="karta">
    <h2 id="karta">Så når du den här sidan</h2>
    <NetworkMap map={map} />
  </section>
</div>
Keep everything else.}
```

**Klart när:** kartan med pixelmaskiner syns under hero. Gröna pulser går Du → Cloudflare → router → Pi 5,
en blå puls går till HA Pi4. Är en maskin offline i API:t blir den grå och dess kabel mörkröd och streckad.
**Commit:** `Frontend: nätverkskartan med live-status`

---

## F09 · Knapparna för avbrott

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/map/MapControls.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/index.css frontend/src/components/map/topology.ts
```

**Prompt:**

```
{1) Create frontend/src/components/map/MapControls.tsx, default export MapControls,
props interface MapControlsProps { sim: Simulation; onToggle: (id: string) => void }.
Import simulationTargets and type Simulation from './topology'. const targets = simulationTargets()

Markup, exactly:
<div className="map-controls">
  <span className="label">Testa avbrott:</span>
  {targets.map((t) => (
    <button key={t.id} type="button" className="tog" aria-pressed={!!sim[t.id]} onClick={() => onToggle(t.id)}>
      {sim[t.id] ? 'Koppla in ' : 'Dra ur '}{t.label}
    </button>
  ))}
</div>

2) Edit frontend/src/pages/HomePage.tsx:
- Change `const [sim] = useState<Simulation>({})` to `const [sim, setSim] = useState<Simulation>({})`
- Add: const toggle = (id: string) => setSim((s) => ({ ...s, [id]: !s[id] }))
- Render <MapControls sim={sim} onToggle={toggle} /> inside the map-card section, directly after <NetworkMap map={map} />.
Keep everything else.}
```

**Klart när:** "Dra ur Pi 5" gör Pi 5 grå, stoppar de gröna pulserna och gör kabeln Du → Cloudflare orange.
HA Pi4:s blå puls fortsätter. "Dra ur Router" släcker allt bakom routern. Homelab-korten nere på sidan följer med.
**Commit:** `Frontend: simulerade avbrott på kartan`

---

## F10 · Hover-rutorna på kartan

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/map/NetworkMap.tsx
/read-only frontend/src/index.css frontend/src/components/map/topology.ts
```

**Prompt:**

```
{Edit frontend/src/components/map/NetworkMap.tsx. Keep everything that exists.

- Add state: const [tipId, setTipId] = useState<string | null>(null)
- Add: const tip = tipId ? tooltipFor(tipId, map) : null
- Import useState from 'react', and hotspots, tooltipFor, tooltipPosition from './topology'.
- Inside <div className="map-wrap">, AFTER the closing </svg>, add exactly:

{hotspots().map((h) => (
  <button
    key={h.id}
    type="button"
    className="hot"
    style={{ left: h.left, top: h.top }}
    aria-label={`Visa status för ${h.label}`}
    onClick={() => setTipId(tipId === h.id ? null : h.id)}
    onMouseEnter={() => setTipId(h.id)}
    onMouseLeave={() => setTipId(null)}
    onFocus={() => setTipId(h.id)}
    onBlur={() => setTipId(null)}
  />
))}
{tip && tipId && (
  <div className="tip" style={tooltipPosition(tipId)}>
    <div className="tip-name">{tip.name}</div>
    <div className={statusClass(tip.status)}>{tip.statusText}</div>
    {tip.rows.map((r) => (
      <div key={r.key} className="tip-row"><span>{r.key}</span><span>{r.value}</span></div>
    ))}
  </div>
)}
}
```

**Klart när:** hover eller Tab till en maskin visar en pixelruta med status och siffror. Pi-rutorna hamnar till vänster
om maskinen, övriga ovanför. Drar du ur Pi 5 visar Cloudflare-rutan "Felsida 502".
**Commit:** `Frontend: hover-rutor på kartan`

---

## F11 · Granskning (Claude)

Pusha branchen och be Claude granska:

```
git push -u origin feature/frontend-design
```

Claude jämför mot mockupen, kollar mobilbredd och städar det modellen missat.
