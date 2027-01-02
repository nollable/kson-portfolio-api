// Ren logik för statistiksidan: läsbara namn, gruppering och förändring mot förra perioden.
import i18n from '../../i18n'
import { OVERCLOCK_TARGET } from '../../fx/overclock'
import { ta } from '../../i18n/admin'
import type { AreaStats, StatsCount } from '../../api/types'

/** Slug till projektnamn. Faller tillbaka på sluggen när projektet inte finns (längre). */
export type TitleOf = (slug: string) => string

// ---------- Namn ----------

/** Startsidans delar i den ordning de kommer när man scrollar. */
export const SECTION_ORDER = ['om', 'projekt', 'homelab', 'karta', 'kontakt'] as const

const SECTION_NAMES = {
  om: 'sections.about',
  projekt: 'sections.projects',
  homelab: 'sections.homelab',
  karta: 'sections.map',
  kontakt: 'sections.contact',
} as const

const CLICK_NAMES = {
  'contact:form': 'click.form',
  'contact:email': 'click.email',
  'contact:copy-email': 'click.copyEmail',
  'contact:cv': 'click.cv',
  'hero:projects': 'click.heroProjects',
  'hero:github': 'click.heroGithub',
  'header:terminal': 'click.terminal',
  'fun:game:play': 'click.gamePlay',
  'fun:game:over': 'click.gameOver',
  'fun:game:again': 'click.gameAgain',
  'fun:unplug:router': 'click.unplugRouter',
  'fun:map:you': 'click.mapYou',
  'fun:map:cloudflare': 'click.mapCloudflare',
  'fun:map:router': 'click.mapRouter',
  'fun:avatar': 'click.avatar',
  'fun:robot:header': 'click.robotHeader',
  'fun:sleigh': 'click.sleigh',
  'fun:gift': 'click.gift',
  'fun:egg': 'click.egg',
  'fun:pumpkin': 'click.pumpkin',
  'fun:robot:footer': 'click.robotFooter',
  'fun:robot:keys': 'click.konami',
  'fun:garage-lamp': 'click.garageLamp',
  'fun:garage-bike': 'click.garageBike',
  'fun:garage-engine': 'click.garageEngine',
  'fun:garage-cones': 'click.garageCones',
  'fun:garage-snake': 'click.garageSnake',
  'fun:garage-console': 'click.garageConsole',
  'fun:garage-hojdhopp': 'click.garageHojdhopp',
  'fun:garage-music': 'click.garageMusic',
  'fun:garage-ambience': 'click.garageAmbience',
  'fun:garage-rev': 'click.garageRev',
  'fun:garage-pool': 'click.garagePool',
  'fun:garage-computer': 'click.garageComputer',
  'fun:garage-rack': 'click.garageRack',
  'fun:garage-bench': 'click.garageBench',
  'fun:garage-camera': 'click.garageCamera',
  'fun:garage-log': 'click.garageLog',
  'fun:fuse-box': 'click.fuseBox',
  'fun:weather': 'click.weather',
  'fun:deploys': 'click.deploys',
  'fun:view:machines': 'click.viewMachines',
  'fun:view:deploys': 'click.viewDeploys',
  'nav:mc': 'click.navMc',
  'nav:lang:en': 'click.langEn',
  'nav:lang:sv': 'click.langSv',
} as const

/** Egennamn som är likadana på båda språken. */
const BRAND_NAMES: Record<string, string> = { 'contact:linkedin': 'LinkedIn', 'contact:github': 'GitHub' }

const kindName = (kind: string) => (kind === 'open' ? ta('click.opened') : kind)

/** En hoj som någon valde i garaget, följt av hojens slug. */
const BIKE = 'fun:garage-bike:'

/** project:<slug>:<demo|repo|open>. Sluggen kan inte innehålla kolon, men regexen tål det ändå. */
function parseProjectClick(target: string): { slug: string; kind: string } | null {
  const m = /^project:(.+):([^:]+)$/.exec(target)
  return m ? { slug: m[1], kind: m[2] } : null
}

const itself: TitleOf = (slug) => slug

/** Det efter prefixet, eller null när target inte börjar så. */
const after = (target: string, prefix: string) => (target.startsWith(prefix) ? target.slice(prefix.length) : null)

/** Klick där slutet säger vilken hoj, vilket kommando eller vilken del det gäller. */
function nameWithEnding(target: string, bikeOf: TitleOf, machineOf: TitleOf): string | null {
  if (target === 'fun:overclock') return ta('click.overclock', { name: machineOf(OVERCLOCK_TARGET) })
  const unplugged = after(target, 'fun:unplug:')
  if (unplugged) return ta('click.unplugMachine', { name: machineOf(unplugged) })
  const onMap = after(target, 'fun:map:')
  if (onMap) return ta('click.mapMachine', { name: machineOf(onMap) })
  const bike = after(target, BIKE)
  if (bike) return bikeOf(bike)
  const photo = after(target, 'fun:bike-photo:')
  if (photo) return ta('click.bikePhoto', { name: bikeOf(photo) })
  const all = after(target, 'fun:bike-all:')
  if (all) return ta('click.bikeAll', { name: bikeOf(all) })
  const log = after(target, 'fun:bike-log:')
  if (log) return ta('click.bikeLog', { name: bikeOf(log) })
  const secret = after(target, 'fun:secret-')
  if (secret) return ta('click.secret', { number: secret })
  const command = after(target, 'terminal:')
  if (command) return ta('click.command', { name: command })
  const section = after(target, 'nav:')
  if (section) return ta('click.nav', { name: sectionName(section) })
  return null
}

export function clickName(target: string, titleOf: TitleOf, bikeOf: TitleOf = itself, machineOf: TitleOf = itself): string {
  const key = CLICK_NAMES[target as keyof typeof CLICK_NAMES]
  if (key) return ta(key)
  if (BRAND_NAMES[target]) return BRAND_NAMES[target]
  const project = parseProjectClick(target)
  if (project) return `${titleOf(project.slug)} (${kindName(project.kind)})`
  return nameWithEnding(target, bikeOf, machineOf) ?? target
}

export function pageName(target: string, titleOf: TitleOf, bikeOf: TitleOf = itself): string {
  if (target === 'page:home') return ta('names.home')
  if (target.startsWith('page:projects:')) return titleOf(target.slice('page:projects:'.length))
  if (target === 'page:mc') return ta('names.garage')
  if (target.startsWith('page:mc:')) return ta('names.motorcycle', { name: bikeOf(target.slice('page:mc:'.length)) })
  return target.replace(/^page:/, '')
}

const sectionId = (target: string) => target.replace(/^section:/, '')

export function sectionName(target: string): string {
  const id = sectionId(target)
  const key = SECTION_NAMES[id as keyof typeof SECTION_NAMES]
  return key ? ta(key) : id
}

const regionNames = new Map<string, Intl.DisplayNames | null>()

/** SE blir Sverige (eller Sweden). Okänd eller ogiltig kod ges tillbaka som den är. */
export function countryName(code: string): string {
  const locale = i18n.t('locale')
  if (!regionNames.has(locale)) {
    try {
      regionNames.set(locale, new Intl.DisplayNames([locale], { type: 'region' }))
    } catch {
      regionNames.set(locale, null)
    }
  }
  try {
    return regionNames.get(locale)?.of(code) ?? code
  } catch {
    return code
  }
}

/** "Stockholm, SE" blir "Stockholm, Sverige". */
export function cityLabel(label: string): string {
  const m = /^(.*), ([A-Z]{2})$/.exec(label)
  return m ? `${m[1]}, ${countryName(m[2])}` : label
}

/** Stad och land, det som finns. */
export function placeOf(v: { city: string | null; country: string | null }): string {
  const country = v.country ? countryName(v.country) : null
  if (v.city && country) return `${v.city}, ${country}`
  return v.city ?? country ?? ta('names.unknownPlace')
}

/** Spårbar länk går före referrer. Tom referrer betyder att besökaren skrev in adressen eller hade bokmärke. */
export function sourceOf(v: { referrer: string | null; campaign: string | null }): string {
  if (v.campaign) return ta('names.link', { code: v.campaign })
  if (!v.referrer || v.referrer === 'direkt') return ta('names.direct')
  return v.referrer
}

// ---------- Klick ----------

export interface ClickItem {
  key: string
  label: string
  count: number
  /** T.ex. "demo 3 · repo 2" för ett projekt. */
  detail?: string
  /** Hojens slug, för pixelbilden. */
  bike?: string
}

const sum = (items: { count: number }[]) => items.reduce((s, i) => s + i.count, 0)
const byCount = (a: ClickItem, b: ClickItem) => b.count - a.count || a.label.localeCompare(b.label, 'sv')

/** Det man klickade på i en del av sajten, flest först. Ett projekts demo, repo och sida blir en rad. */
export function areaItems(area: AreaStats, titleOf: TitleOf, bikeOf: TitleOf, machineOf: TitleOf = itself): ClickItem[] {
  const items: ClickItem[] = []
  const projects = new Map<string, StatsCount[]>()
  for (const { label, count } of area.clicks) {
    const project = parseProjectClick(label)
    if (project) projects.set(project.slug, [...(projects.get(project.slug) ?? []), { label: kindName(project.kind), count }])
    else items.push({ key: label, label: clickName(label, titleOf, bikeOf, machineOf), count, bike: after(label, BIKE) ?? undefined })
  }
  for (const [slug, kinds] of projects) {
    items.push({ key: slug, label: titleOf(slug), count: sum(kinds), detail: kinds.map((k) => `${k.label} ${k.count}`).join(' · ') })
  }
  return items.sort(byCount)
}

/** Det mest klickade på hela sajten. null innan någon har klickat. */
export function topItem(areas: AreaStats[], titleOf: TitleOf, bikeOf: TitleOf, machineOf: TitleOf = itself): ClickItem | null {
  return areas.flatMap((area) => areaItems(area, titleOf, bikeOf, machineOf).slice(0, 1)).sort(byCount)[0] ?? null
}

/** Klick på något i kontaktkortet utom CV:t, som räknas för sig. */
export function contactClicks(clicks: StatsCount[]): number {
  return sum(clicks.filter((c) => c.label.startsWith('contact:') && c.label !== 'contact:cv'))
}

export function cvDownloads(clicks: StatsCount[]): number {
  return sum(clicks.filter((c) => c.label === 'contact:cv'))
}

// ---------- Scroll ----------

/** Hur många av startsidans delar besökaren nådde, räknat till den djupaste. 0 när inget scrollades in. */
export function scrollDepth(sections: string[]): number {
  const ids = new Set(sections.map(sectionId))
  let depth = 0
  SECTION_ORDER.forEach((id, i) => {
    if (ids.has(id)) depth = i + 1
  })
  return depth
}

// ---------- Förändring ----------

export type Trend = 'up' | 'down' | 'flat' | 'none'

export interface Delta {
  text: string
  trend: Trend
  /** Ersätter jämförelsetexten när siffran behöver förklaras, t.ex. att förra perioden var tom. */
  note?: string
}

/** Procentuell förändring. prev null = går inte att jämföra. */
export function relativeDelta(cur: number, prev: number | null): Delta {
  if (prev === null) return { text: '–', trend: 'none', note: ta('delta.cannot') }
  if (cur === prev) return { text: '±0 %', trend: 'flat' }
  if (prev === 0) return { text: ta('delta.new'), trend: 'up', note: ta('delta.nonePrev') }
  const pct = Math.round(((cur - prev) / prev) * 100)
  if (pct === 0) return { text: '±0 %', trend: 'flat' }
  return { text: `${pct > 0 ? '+' : '−'}${Math.abs(pct)} %`, trend: pct > 0 ? 'up' : 'down' }
}

/** Andelar (0-1) jämförs i procentenheter. */
export function pointDelta(cur: number | null, prev: number | null): Delta {
  if (cur === null || prev === null) return { text: '–', trend: 'none', note: ta('delta.noVisits') }
  const pe = Math.round((cur - prev) * 100)
  if (pe === 0) return { text: `±0 ${ta('delta.points')}`, trend: 'flat' }
  return { text: `${pe > 0 ? '+' : '−'}${Math.abs(pe)} ${ta('delta.points')}`, trend: pe > 0 ? 'up' : 'down' }
}

export const ratio = (part: number, whole: number): number | null => (whole > 0 ? part / whole : null)

export const percent = (r: number | null): string => (r === null ? '–' : `${Math.round(r * 100)} %`)

// ---------- Tid och diagram ----------

/** "nyss", "för 4 min sedan", "för 3 h sedan", "för 2 d sedan". */
export function relativeTime(iso: string, now: number): string {
  const sec = Math.max(0, Math.round((now - Date.parse(iso)) / 1000))
  if (sec < 60) return ta('time.now')
  if (sec < 3600) return ta('time.minutes', { count: Math.floor(sec / 60) })
  if (sec < 86_400) return ta('time.hours', { count: Math.floor(sec / 3600) })
  return ta('time.days', { count: Math.floor(sec / 86_400) })
}

export const clock = (iso: string) =>
  new Intl.DateTimeFormat(i18n.t('locale'), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))

/** "2026-12-13" blir "13 dec." Tolkas som UTC så att datumet inte flyttas av tidszonen. */
export const shortDay = (day: string) =>
  new Intl.DateTimeFormat(i18n.t('locale'), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))

/** Jämn skala för y-axeln: steg 1, 2 eller 5 gånger tiopotens, max fyra steg. */
export function yTicks(max: number): number[] {
  if (max <= 0) return [0, 1]
  const raw = max / 4
  const pow = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw && s >= 1) ?? 1
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let t = 0; t <= top; t += step) ticks.push(t)
  return ticks
}

/** Topplistan med resten ihopslaget till "Övriga", med andel av helheten. */
export function topShares(counts: StatsCount[], n: number): { label: string; share: number }[] {
  const total = sum(counts)
  if (total === 0) return []
  const sorted = [...counts].sort((a, b) => b.count - a.count)
  const top = sorted.slice(0, n).map((c) => ({ label: c.label, share: c.count / total }))
  const rest = sum(sorted.slice(n))
  return rest > 0 ? [...top, { label: ta('names.others'), share: rest / total }] : top
}

// ---------- Spårbara länkar ----------

/** Backendens Campaign.MAX_LENGTH. */
export const LINK_CODE_MAX = 32
export const LINK_CODE_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** "Svenskt Näringsliv" blir "svenskt-naringsliv": små bokstäver, å/ä/ö utan prickar, allt annat bindestreck. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/** Koden enligt mallen: företag, och roll om den finns. Kapas vid ett bindestreck så att den ryms. */
export function linkCode(company: string, role: string): string {
  const full = [slugify(company), slugify(role)].filter(Boolean).join('-')
  if (full.length <= LINK_CODE_MAX) return full
  const cut = full.slice(0, LINK_CODE_MAX + 1)
  const at = cut.lastIndexOf('-')
  return (at > 0 ? cut.slice(0, at) : full.slice(0, LINK_CODE_MAX)).replace(/-+$/, '')
}

export const linkUrl = (code: string) => `https://kson.nu/?r=${code}`
