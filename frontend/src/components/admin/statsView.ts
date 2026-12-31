// Ren logik för statistiksidan: läsbara namn, gruppering och förändring mot förra perioden.
import i18n from '../../i18n'
import { ta } from '../../i18n/admin'
import type { StatsCount } from '../../api/types'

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
  'fun:overclock': 'click.overclock',
  'fun:unplug:homelab-pi5': 'click.unplugPi5',
  'fun:unplug:ha-pi4': 'click.unplugPi4',
  'fun:unplug:router': 'click.unplugRouter',
  'fun:map:you': 'click.mapYou',
  'fun:map:cloudflare': 'click.mapCloudflare',
  'fun:map:router': 'click.mapRouter',
  'fun:map:homelab-pi5': 'click.mapPi5',
  'fun:map:ha-pi4': 'click.mapPi4',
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
  'fun:garage-music': 'click.garageMusic',
  'fun:fuse-box': 'click.fuseBox',
} as const

/** Egennamn som är likadana på båda språken. */
const BRAND_NAMES: Record<string, string> = { 'contact:linkedin': 'LinkedIn', 'contact:github': 'GitHub' }

const KIND_NAMES: Record<string, string> = { demo: 'demo', repo: 'repo' }

/** project:<slug>:<demo|repo>. Sluggen kan inte innehålla kolon, men regexen tål det ändå. */
function parseProjectClick(target: string): { slug: string; kind: string } | null {
  const m = /^project:(.+):([^:]+)$/.exec(target)
  return m ? { slug: m[1], kind: m[2] } : null
}

export function clickName(target: string, titleOf: TitleOf): string {
  const key = CLICK_NAMES[target as keyof typeof CLICK_NAMES]
  if (key) return ta(key)
  if (BRAND_NAMES[target]) return BRAND_NAMES[target]
  const project = parseProjectClick(target)
  if (project) return `${titleOf(project.slug)} (${KIND_NAMES[project.kind] ?? project.kind})`
  return target
}

export function pageName(target: string, titleOf: TitleOf): string {
  if (target === 'page:home') return ta('names.home')
  if (target.startsWith('page:projects:')) return titleOf(target.slice('page:projects:'.length))
  if (target === 'page:mc') return ta('names.garage')
  if (target.startsWith('page:mc:')) return ta('names.motorcycle', { slug: target.slice('page:mc:'.length) })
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
}

export interface ClickGroup {
  name: string
  total: number
  items: ClickItem[]
}

const sum = (items: { count: number }[]) => items.reduce((s, i) => s + i.count, 0)
const byCount = (a: ClickItem, b: ClickItem) => b.count - a.count || a.label.localeCompare(b.label, 'sv')

/** Kontakt, Projekt (demo och repo ihop per projekt), Detaljer (småsakerna, fun:*) och Övrigt. Tomma grupper tas bort. */
export function groupClicks(clicks: StatsCount[], titleOf: TitleOf): ClickGroup[] {
  const contact: ClickItem[] = []
  const other: ClickItem[] = []
  const fun: ClickItem[] = []
  const projects = new Map<string, { count: number; kinds: Map<string, number> }>()

  for (const c of clicks) {
    const project = parseProjectClick(c.label)
    if (project) {
      const p = projects.get(project.slug) ?? { count: 0, kinds: new Map<string, number>() }
      p.count += c.count
      p.kinds.set(project.kind, (p.kinds.get(project.kind) ?? 0) + c.count)
      projects.set(project.slug, p)
    } else {
      const item = { key: c.label, label: clickName(c.label, titleOf), count: c.count }
      ;(c.label.startsWith('contact:') ? contact : c.label.startsWith('fun:') ? fun : other).push(item)
    }
  }

  const projectItems: ClickItem[] = [...projects].map(([slug, p]) => ({
    key: slug,
    label: titleOf(slug),
    count: p.count,
    detail: [...p.kinds].map(([kind, n]) => `${KIND_NAMES[kind] ?? kind} ${n}`).join(' · '),
  }))

  const groups: ClickGroup[] = [
    { name: ta('groups.contact'), total: sum(contact), items: contact.sort(byCount) },
    { name: ta('groups.projects'), total: sum(projectItems), items: projectItems.sort(byCount) },
    { name: ta('groups.details'), total: sum(fun), items: fun.sort(byCount) },
    { name: ta('groups.other'), total: sum(other), items: other.sort(byCount) },
  ]
  return groups.filter((g) => g.items.length > 0)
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
