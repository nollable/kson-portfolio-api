# PLAN: kson.nu-frontenden (rad 1–3 i mockupen)

Mål: landningssidan från mockupen med riktig data. Layout, nätverkskartan och homelab-korten.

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

---

# Fas 2: påskäggen (F12–F20)

Mål: överklockning, terminal-läge, robotarmen och minispelet från mockupen. Bara frontend, ingen backend.
Kör precis som i fas 1 (se "Hur du kör" överst): `/drop`, `/clear`, `/model`, sedan `/add`- och `/read-only`-raderna
en i taget, och sist prompten. Prompterna nedan har redan `{` och `}` med, så du kopierar hela blocket.

**Nya givna filer (skrivna i förväg, ska inte ändras av modellen):**
`src/fx/overclock.ts`, `src/fx/konami.ts`, `src/fx/game.ts`, `src/components/terminal/commands.ts`,
sektionen "Fas 2" i `src/index.css`, `getHealth` i `src/api/client.ts` och `/actuator`-proxyn i `vite.config.ts`.

---

## Fas 2 · Förberedelser (du, ingen modell)

Granskningsfixarna från F11 ligger stagade men inte committade. Committa dem först, sedan de givna filerna:

```
cd C:\dev\kson-portfolio-api
git commit -m "Frontend: granskningsfixar efter F11 (kartkablar, mobilbredd, favicon)"
git add frontend
git commit -m "Frontend fas 2: givna filer (fx-hooks, terminalkommandon, CSS, actuator-proxy)"
```

Det första `git commit` tar bara med det som redan är stagat.

Starta om `npm run dev`, eftersom `vite.config.ts` har ändrats. Öppna http://localhost:5173/actuator/health,
du ska få `{"status":"UP"}`.

---

## F12 · Överklockningseffekterna

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/fx/OverclockFx.tsx frontend/src/components/map/NetworkMap.tsx
/read-only frontend/src/index.css frontend/src/fx/overclock.ts
```

**Prompt:**

```
{
1) Create frontend/src/components/fx/OverclockFx.tsx, default export OverclockFx,
props interface OverclockFxProps { phase: OverclockPhase }.
Import type OverclockPhase from '../../fx/overclock'.

Logic:
- phase 'idle': return null
- phase 'cool': return exactly:
<div className="fx-banner cool px">Svalnar...</div>
- phase 'hot': return the markup below

Markup, exactly:
<>
  <div className="smoke" style={{ left: '80%', top: '14%' }} />
  <div className="smoke" style={{ left: '82%', top: '12%', animationDelay: '.35s' }} />
  <div className="smoke" style={{ left: '83.5%', top: '15%', animationDelay: '.7s' }} />
  <div className="fx-banner danger px">TERMISK STRYPNING!</div>
</>

2) Edit frontend/src/components/map/NetworkMap.tsx:
- Add: import type { ReactNode } from 'react'
- Add the optional prop children?: ReactNode to NetworkMapProps
- Change the signature to NetworkMap({ map, children }: NetworkMapProps)
- Render {children} as the LAST child inside <div className="map-wrap">, directly after the tooltip block.
Keep everything else.
}
```

**Klart när:** bygget är grönt. Inget syns ännu, effekterna kopplas in i F13.
**Commit:** `Frontend: överklockningseffekter`

---

## F13 · Knappen "Överklocka Pi 5"

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/map/MapControls.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/fx/overclock.ts frontend/src/components/fx/OverclockFx.tsx frontend/src/components/map/NetworkMap.tsx
```

**Prompt:**

```
{
1) Edit frontend/src/components/map/MapControls.tsx:
- Add these props to MapControlsProps: overclocking: boolean; overclockDisabled: boolean; onOverclock: () => void
- Destructure them in the function signature
- Add exactly this button as the LAST child of <div className="map-controls">, after targets.map(...):
<button type="button" className="tog" aria-pressed={overclocking} disabled={overclockDisabled} onClick={onOverclock}>
  Överklocka Pi 5
</button>

2) Edit frontend/src/pages/HomePage.tsx:
- Import OverclockFx from '../components/fx/OverclockFx'
- Import { useOverclock, applyOverclock } from '../fx/overclock'
- Directly after the toggle function, add:
  const oc = useOverclock()
  const summary = applyOverclock(data, oc.phase)
- Change deriveMap(data, sim) to deriveMap(summary, sim)
- Change summary={data} on HomelabSection to summary={summary}
- Change the className of the map-card section to {oc.phase === 'hot' ? 'map-card oc-hot' : 'map-card'}
- Replace <NetworkMap map={map} /> with exactly:
<NetworkMap map={map}>
  <OverclockFx phase={oc.phase} />
</NetworkMap>
- Give MapControls these three props:
  overclocking={oc.phase !== 'idle'}
  overclockDisabled={!map.siteUp || oc.phase !== 'idle'}
  onOverclock={oc.start}
Keep everything else.
}
```

**Klart när:** "Överklocka Pi 5" gör pulserna regnbågsfärgade och snabba, Pi 5 ryker och "TERMISK STRYPNING!" blinkar.
Pi 5-kortet längre ner visar 100 % CPU och 84°. Efter ungefär 3,5 s kommer "Svalnar..." och sedan blir allt normalt.
Knappen är grå medan det pågår och när Pi 5 eller routern är urdragen.
**Commit:** `Frontend: överklocka Pi 5`

---

## F14 · Terminalen

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/terminal/Terminal.tsx
/read-only frontend/src/index.css frontend/src/components/terminal/commands.ts frontend/src/api/client.ts frontend/src/hooks/useHomelab.ts frontend/src/components/map/topology.ts
```

**Prompt:**

```
{
Create frontend/src/components/terminal/Terminal.tsx, default export Terminal,
props interface TerminalProps { onExit: () => void }.

Imports:
- useState and type FormEvent from 'react'
- useQuery from '@tanstack/react-query'
- getHealth and getProjects from '../../api/client'
- useHomelab from '../../hooks/useHomelab'
- deriveMap from '../map/topology'
- type TerminalLine, and PROMPT, WELCOME, runCommand from './commands'

State:
- const [lines, setLines] = useState<TerminalLine[]>(WELCOME)
- const [input, setInput] = useState('')

Data, exactly:
const { data: summary } = useHomelab()
const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: getProjects })
const health = useQuery({ queryKey: ['health'], queryFn: getHealth })
const healthText = health.data ? JSON.stringify(health.data) : health.error ? 'curl: (7) kunde inte ansluta till servern' : '...'

Logic, function submit(e: FormEvent<HTMLFormElement>):
- call e.preventDefault()
- const result = runCommand(input, { map: deriveMap(summary, {}), projects, health: healthText })
- result.type 'exit': call onExit() and return
- result.type 'clear': setLines([])
- result.type 'print': append { text: `${PROMPT} ${input}`, kind: 'cmd' } and { text: result.text, kind: 'out' } to lines
- finally: setInput('')

Markup, exactly:
<div className="terminal">
  <div className="terminal-inner">
    <div className="terminal-bar">
      <span>kson.nu terminal v1.0</span>
      <button type="button" className="terminal-exit" onClick={onExit}>exit</button>
    </div>
    {lines.map((l, i) => (
      <div key={i} className={l.kind === 'cmd' ? 'terminal-line cmd' : 'terminal-line'}>{l.text}</div>
    ))}
    <form className="terminal-form" onSubmit={submit}>
      <label htmlFor="cmd">{PROMPT}</label>
      <input id="cmd" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" spellCheck={false} autoFocus />
    </form>
  </div>
</div>
}
```

**Klart när:** bygget är grönt. Terminalen syns i F15.
**Commit:** `Frontend: terminal-komponenten`

---

## F15 · Terminal-knappen i headern

**Modell:** `gemma4:12b`

```
/add frontend/src/components/layout/Header.tsx frontend/src/App.tsx
/read-only frontend/src/index.css frontend/src/components/terminal/Terminal.tsx
```

**Prompt:**

```
{
1) Edit frontend/src/components/layout/Header.tsx:
- Add props interface HeaderProps { onTerminal: () => void }
- Change the signature to Header({ onTerminal }: HeaderProps)
- Add exactly this button as the LAST child of <div className="nav-links">, after the Kontakt link:
<button type="button" className="term-btn" onClick={onTerminal}>&gt;_ Terminal</button>

2) Edit frontend/src/App.tsx:
- Import useState from 'react' and Terminal from './components/terminal/Terminal'
- Add these two lines first inside App():
  const [terminal, setTerminal] = useState(false)
  if (terminal) return <Terminal onExit={() => setTerminal(false)} />
- Change <Header /> to <Header onTerminal={() => setTerminal(true)} />
Keep the Routes and everything else.
}
```

**Klart när:** `>_ Terminal` uppe till höger gör hela sidan till en grön terminal med scanlines. `help`, `whoami`,
`status`, `uptime`, `projects` och `curl kson.nu/api/health` svarar med riktig data, `sudo rm -rf /` ger ett skämt,
`clear` tömmer skärmen, och både `exit` och knappen tar dig tillbaka.
**Commit:** `Frontend: terminal-läge`

---

## F16 · Robotarmen och Konami-knappen

**Modell:** `gemma4:12b`

```
/add frontend/src/components/fx/RobotArm.tsx frontend/src/components/layout/Footer.tsx
/read-only frontend/src/index.css frontend/src/fx/konami.ts
```

**Prompt:**

```
{
1) Create frontend/src/components/fx/RobotArm.tsx, default export RobotArm, no props.

Markup, exactly:
<svg className="robot-layer" viewBox="0 0 1100 360" aria-hidden="true">
  <g transform="translate(500 180)">
    <g className="robot-virus-cable">
      <rect x={-6} y={-6} width={12} height={12} fill="#f87171" />
      <rect x={-1} y={-10} width={2} height={4} fill="#b91c1c" />
      <rect x={-1} y={6} width={2} height={4} fill="#b91c1c" />
      <rect x={-10} y={-1} width={4} height={2} fill="#b91c1c" />
      <rect x={6} y={-1} width={4} height={2} fill="#b91c1c" />
      <rect x={-9} y={-9} width={3} height={3} fill="#b91c1c" />
      <rect x={6} y={-9} width={3} height={3} fill="#b91c1c" />
      <rect x={-9} y={6} width={3} height={3} fill="#b91c1c" />
      <rect x={6} y={6} width={3} height={3} fill="#b91c1c" />
      <rect x={-4} y={-3} width={2} height={2} fill="#0b0f17" />
      <rect x={2} y={-3} width={2} height={2} fill="#0b0f17" />
      <rect x={-3} y={2} width={6} height={2} fill="#0b0f17" />
    </g>
  </g>
  <g transform="translate(700 210)">
    <g className="robot-virus-dropped">
      <rect x={-6} y={-6} width={12} height={12} fill="#f87171" />
      <rect x={-1} y={-10} width={2} height={4} fill="#b91c1c" />
      <rect x={-1} y={6} width={2} height={4} fill="#b91c1c" />
      <rect x={-10} y={-1} width={4} height={2} fill="#b91c1c" />
      <rect x={6} y={-1} width={4} height={2} fill="#b91c1c" />
      <rect x={-9} y={-9} width={3} height={3} fill="#b91c1c" />
      <rect x={6} y={-9} width={3} height={3} fill="#b91c1c" />
      <rect x={-9} y={6} width={3} height={3} fill="#b91c1c" />
      <rect x={6} y={6} width={3} height={3} fill="#b91c1c" />
      <rect x={-4} y={-3} width={2} height={2} fill="#0b0f17" />
      <rect x={2} y={-3} width={2} height={2} fill="#0b0f17" />
      <rect x={-3} y={2} width={6} height={2} fill="#0b0f17" />
    </g>
  </g>
  <rect x={682} y={224} width={36} height={6} fill="#9aa4b2" />
  <rect x={686} y={230} width={28} height={34} fill="#6b7585" />
  <rect x={692} y={236} width={3} height={22} fill="#4b5563" />
  <rect x={699} y={236} width={3} height={22} fill="#4b5563" />
  <rect x={706} y={236} width={3} height={22} fill="#4b5563" />
  <rect x={536} y={328} width={48} height={24} fill="#f6a04d" />
  <rect x={528} y={348} width={64} height={8} fill="#6b7585" />
  <rect x={544} y={334} width={8} height={8} fill="#0b0f17" />
  <g className="robot-shoulder">
    <rect x={553} y={220} width={14} height={100} fill="#f6a04d" />
    <g className="robot-elbow">
      <rect x={554} y={130} width={12} height={90} fill="#f6a04d" />
      <rect x={550} y={214} width={20} height={14} fill="#3b4a60" />
      <rect x={548} y={122} width={6} height={14} fill="#9aa4b2" />
      <rect x={566} y={122} width={6} height={14} fill="#9aa4b2" />
      <g transform="translate(560 122)">
        <g className="robot-virus-held">
          <rect x={-6} y={-6} width={12} height={12} fill="#f87171" />
          <rect x={-1} y={-10} width={2} height={4} fill="#b91c1c" />
          <rect x={-1} y={6} width={2} height={4} fill="#b91c1c" />
          <rect x={-10} y={-1} width={4} height={2} fill="#b91c1c" />
          <rect x={6} y={-1} width={4} height={2} fill="#b91c1c" />
          <rect x={-9} y={-9} width={3} height={3} fill="#b91c1c" />
          <rect x={6} y={-9} width={3} height={3} fill="#b91c1c" />
          <rect x={-9} y={6} width={3} height={3} fill="#b91c1c" />
          <rect x={6} y={6} width={3} height={3} fill="#b91c1c" />
          <rect x={-4} y={-3} width={2} height={2} fill="#0b0f17" />
          <rect x={2} y={-3} width={2} height={2} fill="#0b0f17" />
          <rect x={-3} y={2} width={6} height={2} fill="#0b0f17" />
        </g>
      </g>
    </g>
  </g>
  <rect x={550} y={312} width={20} height={16} fill="#3b4a60" />
  <text className="lbl robot-hello" x={560} y={40} textAnchor="middle">HEJ FRÅN EN GAMMAL ROBOTPROGRAMMERARE</text>
</svg>

2) Edit frontend/src/components/layout/Footer.tsx:
- Add: import { triggerKonami } from '../../fx/konami'
- Add exactly this button as the LAST child inside <div className="container">:
<button type="button" className="konami" onClick={triggerKonami} aria-label="Konami-kod: robotarmen">{'\u2191\u2191\u2193\u2193\u2190\u2192\u2190\u2192BA'}</button>

Copy the button text exactly as written, with the \u escapes. Do not replace them with other characters. Keep everything else.
}
```

**Klart när:** bygget är grönt och `↑↑↓↓←→←→BA` syns i grått längst till höger i footern. Robotarmen kopplas in i F17.
**Efter:** pilarna försvinner ofta vid inklistringen. Står det bara `BA` i footern, säg till Claude.
**Commit:** `Frontend: robotarmen och Konami-knappen`

---

## F17 · Koppla in robotarmen

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/pages/HomePage.tsx
/read-only frontend/src/fx/konami.ts frontend/src/components/fx/RobotArm.tsx
```

**Prompt:**

```
{
Edit frontend/src/pages/HomePage.tsx:
- Import RobotArm from '../components/fx/RobotArm'
- Import { useKonami, useTimedFlag, ROBOT_MS } from '../fx/konami'
- Directly after the line const map = deriveMap(summary, sim), add:
  const [robot, showRobot] = useTimedFlag(ROBOT_MS)
  useKonami(showRobot)
- Inside <NetworkMap map={map}>, directly after <OverclockFx phase={oc.phase} />, add exactly:
  {robot && <RobotArm />}
Keep everything else.
}
```

**Klart när:** klick på `↑↑↓↓←→←→BA`, eller samma sekvens på tangentbordet (piltangenterna, sedan B och A), får en orange
industrirobot att dyka upp mellan Cloudflare och routern. Ett rött virus åker in längs kabeln från Du, armen
griper det och slänger det i papperskorgen bredvid routern. Allt försvinner efter ungefär 6 s. Står armen snett: säg till Claude, vinklarna ligger i `index.css`.
**Commit:** `Frontend: robotarmen på Konami-koden`

---

## F18 · Minispelet "Skydda routern"

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/fx/DefendGame.tsx
/read-only frontend/src/index.css frontend/src/fx/game.ts
```

**Prompt:**

```
{
Create frontend/src/components/fx/DefendGame.tsx, default export DefendGame,
props interface DefendGameProps { game: GameState; onHit: (id: number) => void; onRestart: () => void; onClose: () => void }.
Import type GameState and the function packetStyle from '../../fx/game'.

Markup, exactly:
<>
  {game.on && (
    <>
      {game.packets.map((p) => (
        <button key={p.id} type="button" className="pkt" style={packetStyle(p.x)} onClick={() => onHit(p.id)} aria-label="Stoppa paketet">
          <span />
        </button>
      ))}
      <div className="game-hud px">POÄNG {game.score} · LIV {game.lives}</div>
    </>
  )}
  {game.over && (
    <div className="game-over" role="dialog" aria-label="Game over">
      <div className="game-over-title px">GAME OVER</div>
      <div className="game-over-score px">{game.score} paket stoppade</div>
      <div className="game-over-actions">
        <button type="button" className="tog" onClick={onRestart}>Spela igen</button>
        <button type="button" className="tog" onClick={onClose}>Stäng</button>
      </div>
    </div>
  )}
</>
}
```

**Klart när:** bygget är grönt. Spelet syns i F19.
**Commit:** `Frontend: minispelet`

---

## F19 · Spelknappen

**Modell:** `qwen3-coder:30b`

```
/add frontend/src/components/map/MapControls.tsx frontend/src/pages/HomePage.tsx
/read-only frontend/src/fx/game.ts frontend/src/components/fx/DefendGame.tsx
```

**Prompt:**

```
{
1) Edit frontend/src/components/map/MapControls.tsx:
- Add these props to MapControlsProps: playing: boolean; onPlay: () => void
- Destructure them in the function signature
- Add exactly this button as the LAST child of <div className="map-controls">, after the "Överklocka Pi 5" button:
<button type="button" className="tog" aria-pressed={playing} onClick={onPlay}>
  Spela: Skydda routern
</button>

2) Edit frontend/src/pages/HomePage.tsx:
- Import DefendGame from '../components/fx/DefendGame'
- Import { useDefendGame } from '../fx/game'
- Directly after useKonami(showRobot), add:
  const { game, start, hit, close } = useDefendGame()
- Inside <NetworkMap map={map}>, as the LAST child after {robot && <RobotArm />}, add exactly:
  <DefendGame game={game} onHit={hit} onRestart={start} onClose={close} />
- Give MapControls these two props: playing={game.on} onPlay={start}
Keep everything else.
}
```

**Klart när:** "Spela: Skydda routern" startar spelet. Röda paket rusar från Du mot routern och försvinner när du klickar
på dem, med poäng och liv uppe till vänster. Tre paket som når routern ger GAME OVER med "Spela igen" och "Stäng".
Tempot ökar ju fler du stoppar.
**Commit:** `Frontend: spelknappen`

---

## F20 · Granskning av fas 2 (Claude)

Pusha branchen och be Claude granska:

```
git push -u origin feature/frontend-fas2
```

Claude jämför mot mockupen och testar allt ihop: överklockning mitt i ett spel, robotarmen på mobilbredd och terminalen
när API:t är nere. Sedan PR och merge.

---

# Fas 3: besöksräknare, laddtid och deploy-tidslinjen (F21–F25)

Mål: footern visar riktig laddtid och en besöksräknare, och homelab-sektionen får deploy-tidslinjen från mockupen
med riktiga körningar från GitHub Actions. Backenden är skriven och byggd i förväg, modellen gör bara frontend.
Kör precis som i fas 2 (se "Hur du kör" överst): `/drop`, `/clear`, `/model`, sedan `/add`- och `/read-only`-raderna
en i taget, och sist prompten. Prompterna nedan har redan `{` och `}` med, så du kopierar hela blocket.

**Nya givna filer (skrivna i förväg, ska inte ändras av modellen):**

- Backend (byggd med `.\mvnw.cmd -B verify`, 327 tester gröna): Flyway `V4__create_visitor_counter.sql`,
  `domain/deploy/*`, `application/visitor/*`, `application/deploy/*`, `VisitorCounterJdbcAdapter`,
  `adapter/out/github/*`, `ServerTimingFilter`, `VisitorController`, `DeployController`, `VisitorResponse`,
  `DeployHistoryResponse`, `DeployWebMapper`, `DeployProperties`, två nya bönor i `ApplicationConfig`,
  `deploys:` i `application.yaml` och testerna för allt detta.
- Frontend: `src/hooks/useVisitors.ts`, `src/hooks/usePageLoadMs.ts`, `src/hooks/useDeployTimeline.ts`,
  `src/components/layout/footerText.ts`, `src/components/deploys/deploys.ts`, `src/components/deploys/Rocket.tsx`,
  nya funktioner i `src/api/client.ts` och `src/api/types.ts`, och sektionen "Fas 3" i `src/index.css`.

---

## Fas 3 · Förberedelser (du, ingen modell)

Senaste commiten (`Backend fas 3: ...`) innehåller frontend-filerna och den gamla planen, och backenden ligger
stagad bredvid. Gör om det till två rena commits. Ingenting försvinner, `reset --soft` behåller alla filer:

```
cd C:\dev\kson-portfolio-api
git reset --soft HEAD~1
git restore --staged .
git add src
git commit -m "Backend fas 3: besöksräknare (Flyway V4), deployer från GitHub Actions och Server-Timing"
git add frontend
git commit -m "Frontend fas 3: givna filer (besök, laddtid, deploy-tidslinje, CSS)"
git status
```

`git status` ska säga att allt är committat.

**GitHub-token (behövs).** `nollable/kson-portfolio-api` är privat, så GitHub svarar 404 utan token.
Skapa en fine-grained token på GitHub (Settings → Developer settings → Fine-grained tokens) med bara repot
`kson-portfolio-api` och behörigheten **Actions: Read-only**. Lägg den som miljövariabeln `GITHUB_TOKEN` i
IntelliJ:s körkonfiguration (Run → Edit Configurations → Environment variables). Committa den aldrig.
API:t frågar GitHub högst en gång var 5:e minut. Vilket arbetsflöde som visas styrs i `application.yaml`
under `deploys.github` (nu `ci.yml` på `main`).

Starta om API:t i IntelliJ. I loggen ska Flyway skriva att schemat migrerades till version 4.
`npm run dev` behöver inte startas om, `vite.config.ts` är oförändrad. Kontrollera sedan i en vanlig terminal:

```
curl.exe -s -i http://localhost:5173/api/visitors
curl.exe -s http://localhost:5173/api/deploys
```

Det första ger `{"count":0}` med headrarna `Cache-Control: no-store` och `Server-Timing: app;dur=...;desc="Spring Boot"`.
Det andra ger `"available":true` och upp till 8 deployer. Står det `"available":false`: titta i IntelliJ-loggen
efter "Could not read deploys". 403 eller 404 betyder oftast att `GITHUB_TOKEN` saknas eller inte har läsrätt för Actions.

---

## F21 · Laddtiden och besöksräknaren i footern

**Modell:** `/model ollama_chat/qwen3-coder:30b`

```
/add frontend/src/components/layout/FooterStats.tsx frontend/src/components/layout/Footer.tsx
/read-only frontend/src/index.css frontend/src/hooks/useVisitors.ts frontend/src/hooks/usePageLoadMs.ts frontend/src/components/layout/footerText.ts
```

**Prompt:**

```
{
1) Create frontend/src/components/layout/FooterStats.tsx, default export FooterStats, no props.

Imports:
- { useVisitors } from '../../hooks/useVisitors'
- { usePageLoadMs } from '../../hooks/usePageLoadMs'
- { loadText, counterDigits, counterLabel } from './footerText'

Data, exactly:
const visitors = useVisitors()
const pageMs = usePageLoadMs()
const count = visitors.data?.count

Markup, exactly:
<>
  <span className="px footer-stat">
    <span className="footer-dot" aria-hidden="true">{'\u25CF'}</span>
    {loadText(pageMs, visitors.data?.serverMs ?? null)}
  </span>
  <span className="px footer-stat">
    Besökare
    <span className="digits" aria-hidden="true">
      {counterDigits(count).map((d, i) => (
        <span key={i} className="digit">{d}</span>
      ))}
    </span>
    <span className="sr-only">{counterLabel(count)}</span>
  </span>
</>

Copy {'\u25CF'} exactly as written, with the \u escape. Do not replace it with another character.

2) Edit frontend/src/components/layout/Footer.tsx:
- Import FooterStats from './FooterStats', directly after the triggerKonami import
- Replace <span className="px">Körs på en Raspberry Pi 5 bakom Cloudflare Tunnel</span> with exactly:
<FooterStats />
Keep everything else, including the konami button and its \u escapes.
}
```

**Klart när:** footern visar `● Sidan laddades på X ms från Pi:n · API Y ms` och `Besökare` med sex gröna sifferrutor,
till exempel `000001`. Ladda om sidan: samma siffra, eftersom besöket räknas en gång per flik. Öppna sidan i en ny flik:
siffran ökar med 1. Lokalt blir laddtiden högre än på Pi:n, eftersom Vite serverar okomprimerade filer.
Står det `------`: API:t är inte igång.
**Efter:** står det `Sidan laddades` utan grön punkt framför, eller `↑↑↓↓←→←→BA` har blivit bara `BA`: säg till Claude.
**Commit:** `Frontend: laddtid och besöksräknare i footern`

---

## F22 · Raketen som lyfter

**Modell:** `/model ollama_chat/gemma4:12b`

```
/add frontend/src/components/deploys/DeployLaunch.tsx
/read-only frontend/src/index.css frontend/src/hooks/useDeployTimeline.ts frontend/src/components/deploys/deploys.ts frontend/src/components/deploys/Rocket.tsx
```

**Prompt:**

```
{
Create frontend/src/components/deploys/DeployLaunch.tsx, default export DeployLaunch,
props interface DeployLaunchProps { launch: Launch | null }.

Imports:
- import type { Launch } from '../../hooks/useDeployTimeline'
- { LAUNCH_COLORS } from './deploys'
- Rocket from './Rocket'

Logic:
- if launch is null or launch.ok is false: return null
- otherwise return the markup below

Markup, exactly:
<div key={launch.run} className="launch">
  <div className="rocket" style={launch.style}>
    <Rocket colors={LAUNCH_COLORS} big />
  </div>
  <div className="px launch-banner">DEPLOY {launch.shortSha} · {launch.ago} sedan</div>
</div>
}
```

**Klart när:** bygget är grönt. Raketen syns i F24.
**Commit:** `Frontend: raketen som lyfter`

---

## F23 · Deploy-tidslinjen

**Modell:** `/model ollama_chat/qwen3-coder:30b`

```
/add frontend/src/components/deploys/DeployTimeline.tsx
/read-only frontend/src/index.css frontend/src/hooks/useDeployTimeline.ts frontend/src/components/deploys/deploys.ts frontend/src/components/deploys/Rocket.tsx frontend/src/components/deploys/DeployLaunch.tsx
```

**Prompt:**

```
{
Create frontend/src/components/deploys/DeployTimeline.tsx, default export DeployTimeline, no props.

Imports:
- { useDeployTimeline } from '../../hooks/useDeployTimeline'
- { depClass, rocketClass } from './deploys'
- Rocket from './Rocket'
- DeployLaunch from './DeployLaunch'

Data, exactly:
const t = useDeployTimeline()
const cur = t.current

All logic is in useDeployTimeline and deploys.ts. Do not add state, effects or timers.

Markup, exactly:
<div className="deploys">
  <div className="deploys-head">
    <h3>Deployer</h3>
    <span className="section-note">{t.note}</span>
  </div>
  {cur === null ? (
    <p className="muted">{t.emptyText}</p>
  ) : (
    <>
      <div className="deploys-track">
        <button type="button" className="arr" onClick={t.prev} disabled={t.atFirst} aria-label="Äldre deploy">&lt;</button>
        <div className="deploys-scroll">
          <div className="deploys-line" />
          <div className="deploys-grid">
            {t.deploys.map((d, i) => (
              <button key={d.key} type="button" className={depClass(i === t.selected)} onClick={() => t.select(i)} aria-label={d.aria} aria-pressed={i === t.selected}>
                <Rocket colors={d.colors} className={rocketClass(d, t.launch?.index === i)} />
                <span className="px dep-ago">{d.ago}</span>
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="arr" onClick={t.next} disabled={t.atLast} aria-label="Nyare deploy">&gt;</button>
      </div>
      <div className="deploys-detail">
        <div className="deploys-info">
          <div className="deploys-msg">{cur.message}</div>
          <div className="deploys-meta">
            <span className="px deploys-pos">{t.pos}</span> · <span className="mono">{cur.shortSha}</span> · {cur.ago} sedan · bygget tog {cur.duration} · <span className={cur.statusClass}>{cur.statusText}</span>
          </div>
        </div>
      </div>
    </>
  )}
  <DeployLaunch launch={t.launch} />
</div>
}
```

**Klart när:** bygget är grönt. Tidslinjen syns i F24.
**Commit:** `Frontend: deploy-tidslinjen`

---

## F24 · Koppla in deploy-tidslinjen

**Modell:** `/model ollama_chat/gemma4:12b`

```
/add frontend/src/components/homelab/HomelabSection.tsx
/read-only frontend/src/components/deploys/DeployTimeline.tsx
```

**Prompt:**

```
{
Edit frontend/src/components/homelab/HomelabSection.tsx:
- Import DeployTimeline from '../deploys/DeployTimeline', directly after the MachineCard import
- Add exactly this as the LAST child of <section id="homelab" className="section">, directly after {content}:
<DeployTimeline />
Keep everything else.
}
```

**Klart när:** under maskinkorten finns kortet "Deployer" med upp till 8 raketer på en linje, äldst till vänster.
Den nyaste har grön ram. Klick på en raket, eller pilarna `<` och `>`, väljer den och spelar upp den: en lyckad deploy
skjuter upp en stor raket med låga ur kortet och visar den gröna skylten `DEPLOY abc1234 · 3 h sedan` ovanför kortet.
En misslyckad raket ligger ner med röda fenor och skakar i stället. Raden under visar commit-meddelandet och
`8 / 8 · abc1234 · 3 h sedan · bygget tog 3m 27s · LYCKADES`, eller `KRASCHADE I STEG: BUILD AND TEST` i rött.
Klick på den valda raketen spelar upp den igen. `<` är grå på den äldsta och `>` på den nyaste.
Stoppa API:t och ladda om: kortet visar "Kunde inte nå GitHub just nu." och resten av sidan fungerar.
**Commit:** `Frontend: deploy-tidslinjen i homelab-sektionen`

---

## F25 · Granskning av fas 3 (Claude)

Pusha branchen och be Claude granska:

```
git push -u origin feature/frontend-fas3
```

Claude jämför mot mockupen och testar tidslinjen på mobilbredd (raketerna scrollar i sidled, pilarna står kvar),
med prefers-reduced-motion, med API:t nere och med en misslyckad deploy vald. Sedan PR och merge.

---

# Fas 4: projektsidan och riktiga skärmdumpar (F26–F29)

Mål: projektkorten får riktiga skärmdumpar och riktig text, och projektets egen sida (`/projects/<slug>`) får samma
design som resten av sidan. Bilderna serveras av API:t, så att en adminsida senare kan ladda upp nya utan deploy.
Kör precis som i fas 2 (se "Hur du kör" överst): `/drop`, `/clear`, `/model`, sedan `/add`- och `/read-only`-raderna
en i taget, och sist prompten. Prompterna nedan har redan `{` och `}` med, så du kopierar hela blocket.

**Hur bilderna fungerar:** filerna ligger i mappen `data/images` i repot (på Pi:n blir det en Docker-volym).
API:t serverar mappen på `/api/images/...`, och databasen sparar bara sökvägen, till exempel
`/api/images/projects/kson-rental.webp`. Vite skickar redan allt under `/api` vidare till API:t, så frontenden behöver inget nytt.

**Nya givna filer (skrivna i förväg, ska inte ändras av modellen):**

- Backend (inte byggd än, se Förberedelser): `config/ImageProperties.java`, `addResourceHandlers` i `config/WebConfig.java`,
  `app.images` i `application.yaml`, testerna `ImagePropertiesTest` och `ImageServingTest`.
- Bilder och data: `data/images/projects/*.webp` (tre skärmdumpar, 1280 px breda, 113 KB tillsammans),
  `tools/seed/projects.json` (texterna till de tre projekten) och `tools/seed-projects.ps1` (lägger in dem via admin-API:t).
- Frontend: `src/hooks/useProject.ts`, `src/components/projects/projectText.ts` och sektionen "Fas 4" i `src/index.css`.
  Korten visar nu toppen av skärmdumpen (`object-position: top`), och de gamla klasserna `.lead`, `.hero-image` och `.links` är borttagna.

---

## Fas 4 · Förberedelser (du, ingen modell)

Kör allt i en vanlig PowerShell, inte i aider. Ett kommando i taget, och jämför med det som ska synas.

**1. Ny branch.** Filerna ovan ligger redan i din arbetskopia, ocommittade. De följer med till den nya branchen.

```
cd C:\dev\kson-portfolio-api
git switch -c feature/frontend-fas4
git status
```

Överst ska det stå `On branch feature/frontend-fas4`. Under "Untracked files" ska `data/`, `tools/seed-projects.ps1`,
`tools/seed/` och de nya Java- och frontend-filerna synas, och under "Changes not staged" `WebConfig.java`,
`application.yaml`, `index.css` och `AGENTS-frontend.md`. Ser du något annat, stanna och fråga Claude.

**2. Två commits, en för backend och en för frontend.**

```
git add src data tools
git commit -m "Backend fas 4: projektbilder under /api/images och seed-skript för projekten"
git add frontend
git commit -m "Frontend fas 4: givna filer (useProject, projectText, CSS) och plan F26-F29"
git status
```

`git status` ska säga `nothing to commit, working tree clean`.

**3. Bygg backenden.** Docker Desktop ska vara igång, eftersom testerna startar en Postgres i Docker.

```
.\mvnw.cmd -B verify
```

Det tar några minuter. Sist ska det stå `BUILD SUCCESS`. Står det `BUILD FAILURE`: kopiera allt från
`[ERROR]`-raderna och nedåt och klistra in det till Claude. Gå inte vidare förrän bygget är grönt.

**4. Starta om API:t i IntelliJ** (röda fyrkanten, sedan den gröna pilen). Kontrollera sedan att bilderna serveras:

```
curl.exe -s -I http://localhost:8080/api/images/projects/kson-rental.webp
```

Första raden ska vara `HTTP/1.1 200`, och bland headrarna ska `Cache-Control: max-age=86400, public` finnas.
Blir det `404`: öppna Run → Edit Configurations i IntelliJ och kolla att **Working directory** är
`C:\dev\kson-portfolio-api`. Mappen `data/images` letas upp därifrån.

**5. Lägg in projekten.** Skriptet läser `tools/seed/projects.json` och skickar varje projekt till admin-API:t.
Finns projektet redan uppdateras det, så du kan köra skriptet igen när du har ändrat texterna.

```
powershell -ExecutionPolicy Bypass -File .\tools\seed-projects.ps1
```

Det ska skriva `Skapade      kson-rental`, `Skapade      kson-nu`, `Skapade      startsida-lokal-ai` och sist `Klart.`
Rader som börjar med `Finns också, rörs inte:` är gamla testprojekt i din lokala databas. Vill du bli av med ett:

```
curl.exe -s -X DELETE http://localhost:8080/api/admin/projects/<slug>
```

**6. Kontrollera i webbläsaren.** `npm run dev` behöver inte startas om. Ladda om http://localhost:5173:
projektkorten visar de tre skärmdumparna. Projektsidan ser fortfarande ut som förut, det är den som tasks F26–F28 gör om.

**Texterna** i `tools/seed/projects.json` är utkast skrivna av Claude. Läs dem och ändra det som inte stämmer.
Ändra i filen och kör skriptet igen (steg 5), och committa sedan:

```
git add tools
git commit -m "Projekttexter: egna formuleringar"
```

---

## F26 · Projektets detaljvy

**Modell:** `/model ollama_chat/gemma4:12b`

```
/add frontend/src/components/projects/ProjectDetail.tsx
/read-only frontend/src/index.css frontend/src/components/projects/projectText.ts frontend/src/api/types.ts
```

**Prompt:**

````
{
Create frontend/src/components/projects/ProjectDetail.tsx, default export ProjectDetail,
props interface ProjectDetailProps { project: Project }.

Imports:
- { Link } from 'react-router'
- import type { Project } from '../../api/types'
- { imageAlt, paragraphs, projectLinks, statusBadge } from './projectText'

Data, exactly:
const badge = statusBadge(project.status)
const links = projectLinks(project)

Markup, exactly:
<article className="project-page">
  <Link to="/" className="px back-link">{'\u2190'} Alla projekt</Link>
  <div className="project-head">
    <span className="eyebrow">Projekt</span>
    <div className="project-title-row">
      <h1>{project.title}</h1>
      <span className={badge.className}>{badge.text}</span>
    </div>
    <p className="project-lead">{project.summary}</p>
  </div>
  {project.imageUrl && <img className="project-shot" src={project.imageUrl} alt={imageAlt(project)} />}
  <div className="project-grid">
    <div className="project-text">
      {paragraphs(project.description).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
    <aside className="project-side">
      <h2>Byggt med</h2>
      <ul className="tags">
        {project.techStack.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      {links.length > 0 && (
        <>
          <h2>Länkar</h2>
          <div className="project-actions">
            {links.map((l) => (
              <a key={l.href} className={l.className} href={l.href} target="_blank" rel="noreferrer">{l.text}</a>
            ))}
          </div>
        </>
      )}
    </aside>
  </div>
</article>

Copy {'\u2190'} exactly as written, with the \u escape. Do not replace it with another character.
No state, no effects. All logic is in projectText.ts.
}
````

**Klart när:** bygget är grönt. Sidan syns i F27.
**Efter:** står det `Alla projekt` utan pil framför i filen: säg till Claude.
**Commit:** `Frontend: projektets detaljvy`

---

## F27 · Projektsidan i den nya designen

**Modell:** `/model ollama_chat/qwen3-coder:30b`

```
/add frontend/src/pages/ProjectPage.tsx
/read-only frontend/src/index.css frontend/src/hooks/useProject.ts frontend/src/components/projects/ProjectDetail.tsx
```

**Prompt:**

````
{
Rewrite frontend/src/pages/ProjectPage.tsx. Keep default export ProjectPage, no props.
The old useQuery code moves into the given hook useProject, so remove it.

Imports (replace all old imports with exactly these):
- { Link, useParams } from 'react-router'
- { useProject } from '../hooks/useProject'
- ProjectDetail from '../components/projects/ProjectDetail'

Data, exactly:
const { slug = '' } = useParams()
const s = useProject(slug)

Return, in this order:

1) if (s.notFound) return exactly:
<div className="project-state">
  <h1>Projektet finns inte</h1>
  <Link to="/" className="btn ghost">{'\u2190'} Till startsidan</Link>
</div>

2) if (s.errorText) return exactly:
<div className="project-state">
  <p className="error">{s.errorText}</p>
  <Link to="/" className="btn ghost">{'\u2190'} Till startsidan</Link>
</div>

3) if (!s.project) return exactly:
<div className="project-state">
  <p className="muted">Laddar projektet...</p>
</div>

4) otherwise return exactly:
<ProjectDetail project={s.project} />

Copy {'\u2190'} exactly as written, with the \u escape. Do not replace it with another character.
No useQuery, no state, no effects in this file. All logic is in useProject.
}
````

**Klart när:** klick på "kson rental" på ett projektkort öppnar sidan **överst**, med `← ALLA PROJEKT`, rubriken
`kson rental` och `LIVE` i grönt bredvid, ingressen, skärmdumpen i full bredd och texten i tre stycken. Till höger
ligger rutan `BYGGT MED` med taggarna och `LÄNKAR` med den gröna knappen `rental.kson.nu →` och `Koden på GitHub →`.
Fliken heter `kson rental · kson.nu`. "kson.nu" har `PÅGÅR` i orange och bara GitHub-knappen.
Gör fönstret smalt (under 760 px): rutan med taggar och länkar hamnar under texten.
Gå till http://localhost:5173/projects/finns-inte: `Projektet finns inte` och knappen `← Till startsidan`.
**Commit:** `Frontend: projektsidan i den nya designen`

---

## F28 · Statusetiketten på korten

**Modell:** `/model ollama_chat/gemma4:12b`

```
/add frontend/src/components/home/ProjectCard.tsx
/read-only frontend/src/components/projects/projectText.ts
```

**Prompt:**

````
{
Edit frontend/src/components/home/ProjectCard.tsx:
- Change the type import to exactly: import type { Project } from '../../api/types'
- Directly after that line, add: import { statusBadge } from '../projects/projectText'
- Remove the whole const badgeMap = { ... } object and the line const badge = badgeMap[project.status]
- In their place, add exactly:
  const badge = statusBadge(project.status)
Keep everything else, including the link logic and the markup.
}
````

**Klart när:** korten ser ut precis som förut: `LIVE` i grönt på kson rental och startsidan, `PÅGÅR` i orange på kson.nu.
Etiketterna kommer nu från samma ställe som på projektsidan.
**Commit:** `Frontend: statusetiketten från projectText`

---

## F29 · Granskning av fas 4 (Claude)

Pusha branchen och be Claude granska:

```
git push -u origin feature/frontend-fas4
```

Claude jämför korten och projektsidan med mockupen, testar på mobilbredd, med ett projekt utan bild och utan länkar,
med ett slug som inte finns och med API:t nere. Sedan PR och merge.

---

# Fas 5: statistik, CV och upptid (F30–F34)

Mål: adminsidan visar klick per projekt och varifrån besökarna kommer, CV:t går att ladda upp i admin och ladda ner
från kontaktkortet, och maskinkorten får en stapel per dag som visar upptiden de senaste 30 dagarna.
Kör precis som i fas 4 (se "Hur du kör" överst): `/drop`, `/clear`, `/model`, sedan `/add`- och `/read-only`-raderna
en i taget, och sist prompten. Prompterna nedan har redan `{` och `}` med, så du kopierar hela blocket.

**Hur upptiden fungerar:** API:t frågar maskinerna var femte minut (första gången en minut efter start) och sparar om de
svarade, i tabellen `uptime_sample`. Raderna sparas i 90 dagar. Historiken börjar alltså när du startar den nya backenden:
dagar utan stickprov är grå, och det står "Historiken har precis börjat" tills det första stickprovet finns.

**Nya givna filer (skrivna i förväg, ska inte ändras av modellen):**

- Backend (byggd mot enhetstesterna men inte mot Postgres, se Förberedelser):
  referrer i statistiken (`domain/stats/Referrer.java`, `V6__add_stats_referrer.sql`, ändringar i `StatsJdbcAdapter`,
  `StatsSummary`, `VisitorController` m.fl.), CV:t (`domain/cv`, `application/cv`, `FileSystemCvStore`, `CvController`,
  `AdminCvController`, `CvProperties`), upptiden (`UptimeService`, `UptimeJdbcAdapter`, `UptimeSampler`, `UptimeController`,
  `SchedulingConfig`, `UptimeProperties`, `V7__create_uptime_sample.sql`), tester för allt, `src/test/resources/application.properties`
  (stänger av stickprovsjobbet i testerna), `application.yaml`, `Dockerfile` och `deploy/docker-compose.yml` (ny volym för CV:t).
- Frontend: `src/hooks/useCv.ts`, `src/hooks/useUptime.ts`, `src/components/homelab/uptimeView.ts`,
  `src/components/admin/useProjectClicks.ts`, `src/components/admin/useCvAdmin.ts`, `getCvStatus`, `getUptime` och
  referrern i `src/api/client.ts`, `uploadCv` och `deleteCv` i `src/api/admin.ts`, typerna i `src/api/types.ts`,
  sektionen "Fas 5" i `src/index.css` och i `src/pages/AdminProjectsPage.css`.

---

## Fas 5 · Förberedelser (du, ingen modell)

Kör allt i en vanlig PowerShell, inte i aider. Ett kommando i taget, och jämför med det som ska synas.

**1. Branchen.** Claude har redan skapat `feature/fas5` från `feature/admin-projekt`, och filerna ovan ligger ocommittade i den.
Merga gärna PR:en för `feature/admin-projekt` först, men det går också bra efteråt.

```
cd C:\dev\kson-portfolio-api
git status
```

Överst ska det stå `On branch feature/fas5`. Under "Changes not staged" och "Untracked files" ska de nya Java-filerna,
migreringarna, `application.yaml`, `Dockerfile`, `deploy/docker-compose.yml` och frontend-filerna ovan synas.
Även dina egna `frontend/src/pages/AdminStatsPage.css` och `frontend/src/index.txt` syns, de ska inte med.

**2. Två commits, en för backend och en för frontend.**

```
git add src deploy Dockerfile .gitignore
git commit -m "Backend fas 5: referrer i statistiken, CV-uppladdning och upptidshistorik"
git add frontend
git reset frontend/src/index.txt frontend/src/pages/AdminStatsPage.css
git commit -m "Frontend fas 5: givna filer (useCv, useUptime, uptimeView, useProjectClicks, useCvAdmin, CSS) och plan F30-F34"
git status
```

`git status` ska bara visa `AdminStatsPage.css` och `index.txt`.

**3. Bygg backenden.** Docker Desktop ska vara igång, eftersom testerna startar en Postgres i Docker.

```
.\mvnw.cmd -B verify
```

Sist ska det stå `BUILD SUCCESS`. Står det `BUILD FAILURE`: kopiera allt från `[ERROR]`-raderna och nedåt och klistra in
det till Claude. Gå inte vidare förrän bygget är grönt. SQL:en för referrern och upptiden har bara testats här, mot Postgres.

**4. Starta om API:t i IntelliJ** (röda fyrkanten, sedan den gröna pilen). Flyway kör V6 och V7 av sig själv. Kontrollera sedan:

```
curl.exe -s http://localhost:8080/api/cv/status
curl.exe -s "http://localhost:8080/api/homelab/uptime?days=3"
```

Det första ska svara `{"available":false,"updatedAt":null}`. Det andra ska lista dina två maskiner med tre dagar var,
alla med `"percent":null`. Vänta en minut och kör det andra igen: nu har dagens dag ett värde.

**5.** `npm run dev` behöver inte startas om.

---

## F30 · Klick per projekt och varifrån besökarna kommer

**Modell:** `/model ollama_chat/qwen3-coder:30b`

```
/add frontend/src/pages/AdminProjectsPage.tsx frontend/src/pages/AdminStatsPage.tsx
/read-only frontend/src/components/admin/useProjectClicks.ts frontend/src/pages/AdminProjectsPage.css frontend/src/api/types.ts
```

**Prompt:**

````
{
1) Edit frontend/src/pages/AdminProjectsPage.tsx:
- Import { useProjectClicks } from '../components/admin/useProjectClicks'
- In AdminProjectsPage, directly after the line with useState<string | null>(null), add:
  const clicks = useProjectClicks()
- Give <ProjectRow> one more prop, directly after project={p}:
  clicks={clicks(p.slug)}
- Add clicks: string | null to RowProps, directly after project: Project
- Destructure clicks in the ProjectRow signature, directly after project
- Inside <div className="ap-meta">, add exactly this as the LAST line, after the date:
{clicks && <> · <span className="ap-clicks" title="Klick på demo och GitHub, senaste 30 dagarna">{clicks}</span></>}

2) Edit frontend/src/pages/AdminStatsPage.tsx:
- Add exactly this as the FIRST child of <div className="admin-grid">, before "Mest klickat":
<CountList title="Varifrån" counts={data.referrers} empty="Inga besök än." />
Keep everything else.
}
````

**Klart när:** på http://localhost:5173/admin/projects står det till exempel `· 0 klick` i blått sist på varje projektrad.
Klicka på "Koden på GitHub" på ett projektkort på startsidan, ladda om adminsidan: siffran har ökat med ett.
På /admin/stats finns rutan "Varifrån" först. Besök sidan via en länk från en annan sajt, då står domänen där,
annars `direkt`.
**Commit:** `Frontend: klick per projekt och varifrån besökarna kommer`

---

## F31 · Upptidsstaplarna

**Modell:** `/model ollama_chat/gemma4:12b`

```
/add frontend/src/components/homelab/UptimeBars.tsx
/read-only frontend/src/index.css frontend/src/components/homelab/uptimeView.ts frontend/src/api/types.ts
```

**Prompt:**

````
{
Create frontend/src/components/homelab/UptimeBars.tsx, default export UptimeBars,
props interface UptimeBarsProps { uptime: NodeUptime }.

Imports:
- import type { NodeUptime } from '../../api/types'
- { uptimeView } from './uptimeView'

Data, exactly:
const view = uptimeView(uptime)

Markup, exactly:
<div className="uptime">
  <div className="uptime-head">
    <span className="stat-label">Upptid</span>
    <span className="uptime-label">{view.label}</span>
  </div>
  <div className="uptime-bars" role="img" aria-label={`Upptid: ${view.label}`}>
    {view.bars.map((b) => (
      <span key={b.key} className={b.className} title={b.title} />
    ))}
  </div>
</div>

No state, no effects. All logic is in uptimeView.ts.
}
````

**Klart när:** bygget är grönt. Staplarna syns i F32.
**Commit:** `Frontend: upptidsstaplarna`

---

## F32 · Upptiden på maskinkorten

**Modell:** `/model ollama_chat/qwen3-coder:30b`

```
/add frontend/src/components/homelab/MachineCard.tsx frontend/src/components/homelab/HomelabSection.tsx
/read-only frontend/src/components/homelab/UptimeBars.tsx frontend/src/hooks/useUptime.ts frontend/src/api/types.ts
```

**Prompt:**

````
{
1) Edit frontend/src/components/homelab/MachineCard.tsx:
- Change the type import to: import type { HomelabNode, NodeUptime } from '../../api/types'
- Import UptimeBars from './UptimeBars'
- Add the optional prop uptime?: NodeUptime to MachineCardProps, after statusText
- Destructure uptime in the function signature, after statusText
- Add exactly this as the LAST child of <div className="machine">, directly after the closing tag of <div className="stats">:
{uptime && <UptimeBars uptime={uptime} />}

2) Edit frontend/src/components/homelab/HomelabSection.tsx:
- Import { useUptime, uptimeFor } from '../../hooks/useUptime'
- As the first line inside the HomelabSection function body, add:
  const uptime = useUptime()
- Give <MachineCard> one more prop, after statusText={s.statusText}:
  uptime={uptimeFor(uptime.data, node.id)}
Keep everything else.
}
````

**Klart när:** varje maskinkort har längst ner raden "UPPTID" med 30 smala staplar. Dagens stapel är grön, de äldre är grå,
och till höger står till exempel `100 % de senaste 30 dagarna`. Håll musen över en stapel: datum och procent syns.
Drar du ur en maskin syns det som en orange eller röd stapel efter några stickprov (var femte minut).
**Efter:** kolla på mobilbredd (cirka 375 px) att staplarna får plats och att texten inte går utanför kortet.
**Commit:** `Frontend: upptid på maskinkorten`

---

## F33 · CV:t i admin och på kontaktkortet

**Modell:** `/model ollama_chat/qwen3-coder:30b`

```
/add frontend/src/components/admin/CvCard.tsx frontend/src/pages/AdminProjectsPage.tsx frontend/src/components/home/ContactCard.tsx
/read-only frontend/src/components/admin/useCvAdmin.ts frontend/src/hooks/useCv.ts frontend/src/pages/AdminProjectsPage.css
```

**Prompt:**

````
{
1) Create frontend/src/components/admin/CvCard.tsx, default export CvCard, no props.

Imports:
- { CV_URL } from '../../hooks/useCv'
- { useCvAdmin } from './useCvAdmin'

Data, exactly:
const cv = useCvAdmin()

Markup, exactly:
<section className="admin-card cv-card">
  <div>
    <h2>CV</h2>
    <p>{cv.statusText}</p>
    {cv.error && <p className="error">{cv.error}</p>}
  </div>
  <div className="cv-actions">
    {cv.available && (
      <a className="ap-btn" href={CV_URL} target="_blank" rel="noreferrer">Visa</a>
    )}
    <label className="ap-btn primary">
      {cv.busy ? 'Laddar upp...' : cv.available ? 'Byt CV' : 'Ladda upp CV'}
      <input type="file" accept="application/pdf" hidden disabled={cv.busy} onChange={cv.onFile} />
    </label>
    {cv.available && (
      <button type="button" className="ap-btn danger" disabled={cv.busy} onClick={cv.remove}>Ta bort</button>
    )}
  </div>
</section>

No state, no effects. All logic is in useCvAdmin.ts.

2) Edit frontend/src/pages/AdminProjectsPage.tsx:
- Import CvCard from '../components/admin/CvCard'
- Add exactly this directly after the closing tag of <div className="admin-head">:
<CvCard />

3) Edit frontend/src/components/home/ContactCard.tsx:
- Import { CV_URL, useCvAvailable } from '../../hooks/useCv'
- Directly after the line const [copied, setCopied] = useState(false), add:
  const cv = useCvAvailable()
- Inside <div className="contact-actions">, add exactly this directly after the "Skicka mejl" link:
{cv && (
  <a className="px-btn" href={CV_URL} target="_blank" rel="noreferrer" onClick={() => trackClick('contact:cv')}>
    Ladda ner CV
  </a>
)}
Keep everything else.
}
````

**Klart när:** på /admin/projects finns rutan "CV" med texten `Inget CV uppladdat`. Ladda upp en PDF: det står
`Uppladdat 2026-12-12` och knapparna "Visa", "Byt CV" och "Ta bort" syns. På startsidan har kontaktkortet fått knappen
"Ladda ner CV" efter "Skicka mejl", och den öppnar PDF:en. Prova att ladda upp en bild i admin: ett rött fel, inget byts.
Tar du bort CV:t försvinner knappen på startsidan när du laddar om.
**Commit:** `Frontend: CV i admin och på kontaktkortet`

---

## F34 · Granskning av fas 5 (Claude)

Pusha branchen och be Claude granska:

```
git push -u origin feature/fas5
```

Claude kollar staplarna och CV-knappen på mobilbredd, adminsidan utan inloggning och med API:t nere, att en fil som
inte är en PDF stoppas, och att referrern bara sparar domänen. Sedan PR och merge. Efter deployen: ladda upp CV:t
på kson.nu/admin/projects, eftersom CV-volymen på Pi:n börjar tom.
