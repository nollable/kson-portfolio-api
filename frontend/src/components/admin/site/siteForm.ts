import type { SectionSetting, SiteDraft, SiteLists, SiteSettings, Situation, Theme, TimelineItem, Translated } from '../../../api/types'
import type { FigureClothes } from '../../../site/clothes'
import { type Features, readFeatures } from '../../../site/features'
import { readClothes, readMoves } from '../../../site/figure'
import { type Lists, readLists, STANDARD_LISTS } from '../../../site/lists'
import type { FigureMoves } from '../../../site/moves'
import { type Garage, readGarage } from '../../../site/garage'
import { readSections } from '../../../site/sections'
import { SITUATIONS, STANDARD_SITUATION } from '../../../site/situation'
import { STANDARD_THEME } from '../../../site/theme'
import { shownText, standardText, withText } from './siteTexts'

/** Texterna som går att ändra, i samma ordning som på sidan. Samma nycklar som SiteSettingsRules.TEXT_KEYS i backend. */
export const TEXT_GROUPS = {
  hero: ['hero.selfHosted', 'hero.title', 'hero.lead', 'hero.projects', 'hero.github'],
  about: ['about.eyebrow', 'about.heading', 'about.p1', 'about.p2', 'about.p3', 'about.offlineLabel'],
  contact: [
    'contact.title', 'contact.name', 'contact.intro',
    'contact.facts.location', 'contact.facts.locationValue', 'contact.facts.stack', 'contact.facts.stackValue',
    'contact.facts.likes', 'contact.facts.likesValue', 'contact.facts.background', 'contact.facts.backgroundValue',
    'contact.send', 'contact.cv', 'contact.cvSv', 'contact.cvEn', 'contact.copyEmail', 'contact.copied',
    'contact.linkedin', 'contact.github',
  ],
  situation: ['situation.JOB_SEEKING.line', 'situation.INTERNSHIP.line', 'situation.EMPLOYED.line', 'situation.VACATION.line'],
  garage: [
    'mc.garage.eyebrow', 'mc.garage.ownHeading', 'mc.garage.lead', 'mc.garage.title',
    'mc.garage.lampOff', 'mc.garage.lampOn', 'mc.garage.open',
    'mc.garage.free.status', 'mc.garage.free.name', 'mc.garage.free.text', 'mc.garage.log.eyebrow', 'mc.garage.log.heading',
  ],
  bike: [
    'mc.bike.back', 'mc.bike.fuse.title', 'mc.bike.fuse.intro',
    'mc.bike.gallery.eyebrow', 'mc.bike.gallery.title', 'mc.bike.log.eyebrow', 'mc.bike.log.title',
  ],
} as const

export type TextKey = (typeof TEXT_GROUPS)[keyof typeof TEXT_GROUPS][number]

const TEXT_KEYS: readonly TextKey[] = Object.values(TEXT_GROUPS).flat()

/** En rad i en lista. id följer raden när den flyttas och sparas aldrig. */
export interface Row<T> {
  id: number
  value: T
}

export interface SiteForm {
  texts: Record<TextKey, Translated>
  timeline: Row<TimelineItem>[]
  offline: Row<Translated>[]
  lines: Row<Translated>[]
  sections: SectionSetting[]
  situation: Situation
  theme: Theme
  clothes: FigureClothes
  moves: FigureMoves
  weather: boolean
  features: Features
  garage: Garage
}

const EMPTY: Translated = { sv: '', en: '' }
export const emptyText = (): Translated => ({ ...EMPTY })
export const emptyTimelineItem = (): TimelineItem => ({ when: EMPTY, title: EMPTY, text: EMPTY })

let lastId = 0
export const newRow = <T>(value: T): Row<T> => ({ id: ++lastId, value })

/** Fälten i formuläret, med standardvärden där inget är ändrat. */
export function toForm(settings: SiteSettings): SiteForm {
  const lists = readLists(settings.lists)
  return {
    texts: Object.fromEntries(TEXT_KEYS.map((key) => [key, shownText(settings, key)])) as SiteForm['texts'],
    timeline: lists.timeline.map(newRow),
    offline: lists.offline.map(newRow),
    lines: lists.lines.map(newRow),
    sections: readSections(settings.sections),
    situation: settings.situation ?? STANDARD_SITUATION,
    theme: settings.theme ?? STANDARD_THEME,
    clothes: readClothes(settings.figure),
    moves: readMoves(settings.figure),
    weather: settings.weather?.enabled ?? true,
    features: readFeatures(settings.features),
    garage: readGarage(settings.garage),
  }
}

const trimmed = ({ sv, en }: Translated): Translated => ({ sv: sv.trim(), en: en.trim() })
const isBlank = ({ sv, en }: Translated) => !sv && !en
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const trimmedItem = (item: TimelineItem): TimelineItem =>
  ({ when: trimmed(item.when), title: trimmed(item.title), text: trimmed(item.text) })

/** Listan som ska sparas: utan tomma rader, och null när den är samma som standardlistan. */
function savedList<K extends keyof Lists>(name: K, items: Lists[K]): Lists[K] | null {
  return same(items, STANDARD_LISTS[name]) ? null : items
}

/** Om listan är samma som standardlistan. Då finns inget att återställa. */
export const isStandardList = <K extends keyof Lists>(name: K, form: SiteForm): boolean => toLists(form)[name] === null

function toLists(form: SiteForm): Required<SiteLists> {
  const texts = (rows: Row<Translated>[]) => rows.map((row) => trimmed(row.value)).filter((text) => !isBlank(text))
  return {
    timeline: savedList('timeline', form.timeline.map((row) => trimmedItem(row.value))
      .filter((item) => ![item.when, item.title, item.text].every(isBlank))),
    offline: savedList('offline', texts(form.offline)),
    lines: savedList('lines', texts(form.lines)),
  }
}

/** Den egna texten sparas bara när den är vald. Inställningarna är öppna för alla, så en gammal text får inte ligga kvar. */
function toSituation(situation: Situation): Situation {
  const { type, until, then, custom } = situation
  const text = custom && chosenSituations(situation).includes('CUSTOM') ? trimmed(custom) : EMPTY
  return { type, until, then: until === null ? null : then, custom: isBlank(text) ? null : text }
}

/** Det som ska sparas. Inställningar som formuläret inte känner till följer med orörda. */
export function toSettings(base: SiteSettings, form: SiteForm): SiteSettings {
  const settings = TEXT_KEYS.reduce((result, key) => withText(result, key, form.texts[key]), base)
  return {
    ...settings,
    lists: toLists(form),
    sections: form.sections,
    situation: toSituation(form.situation),
    theme: form.theme,
    figure: { ...settings.figure, ...form.clothes, ...form.moves },
    weather: { enabled: form.weather },
    features: form.features,
    // Ett orört garage sparas inte, så att det följer med om standardvärdena ändras.
    garage: same(form.garage, readGarage(base.garage)) ? base.garage : form.garage,
  }
}

/** Om formuläret skiljer sig från det som är sparat. */
export const isDirty = (saved: SiteSettings, form: SiteForm): boolean =>
  !same(toSettings(saved, form), toSettings(saved, toForm(saved)))

export type EnglishGap = 'englishUnchanged' | 'englishMissing' | null

/** Svenskan är ändrad men engelskan är tom eller fortfarande standardtexten. */
export function textGap(key: string, text: Translated): EnglishGap {
  const standard = standardText(key)
  const { sv, en } = trimmed(text)
  return sv && sv !== standard.sv && (!en || en === standard.en) ? 'englishUnchanged' : null
}

/** I listor och egen situation finns ingen standardtext att falla tillbaka på, så där visas svenskan. */
export const ownGap = (text: Translated): EnglishGap => (text.sv.trim() && !text.en.trim() ? 'englishMissing' : null)

/** Som ownGap, men säger också till när svenskan i en standardrad är ändrad och engelskan är kvar. */
export function listGap(text: Translated, standards: Translated[]): EnglishGap {
  const { sv, en } = trimmed(text)
  return sv && en && standards.some((standard) => standard.en === en && standard.sv !== sv) ? 'englishUnchanged' : ownGap(text)
}

export const TIMELINE_PARTS = ['when', 'title', 'text'] as const

/** Standardtexterna för en del av tidslinjen, för listGap. */
export const timelineStandards = (part: keyof TimelineItem) => STANDARD_LISTS.timeline.map((item) => item[part])

/** De situationer som är valda: den som gäller nu, och den som gäller efter slutdatumet. */
export const chosenSituations = ({ type, until, then }: Situation) =>
  SITUATIONS.filter((name) => name === type || (until !== null && name === then))

/** Raderna under namnet som syns i formuläret: de för de valda situationerna. */
export const situationLines = (situation: Situation) =>
  TEXT_GROUPS.situation.filter((key) => chosenSituations(situation).some((name) => key === `situation.${name}.line`))

/** Korten på adminsidan som går att ändra i. room är hur garaget ser ut, och garage är texterna i det. */
export const CARDS = ['situation', 'theme', 'sections', 'hero', 'about', 'timeline', 'offline', 'figure', 'lines', 'contact', 'room', 'garage', 'bike', 'features'] as const

export type Card = (typeof CARDS)[number]

function gapsIn(card: Card, form: SiteForm): EnglishGap[] {
  const inTexts = (keys: readonly TextKey[]) => keys.map((key) => textGap(key, form.texts[key]))
  switch (card) {
    case 'situation': {
      const { custom } = form.situation
      const own = custom && chosenSituations(form.situation).includes('CUSTOM') ? ownGap(custom) : null
      return [...inTexts(situationLines(form.situation)), own]
    }
    case 'hero':
    case 'about':
    case 'contact':
    case 'garage':
    case 'bike':
      return inTexts(TEXT_GROUPS[card])
    case 'timeline':
      return form.timeline.flatMap(({ value }) => TIMELINE_PARTS.map((part) => listGap(value[part], timelineStandards(part))))
    case 'offline':
    case 'lines':
      return form[card].map(({ value }) => listGap(value, STANDARD_LISTS[card]))
    default:
      return []
  }
}

/** Hur många synliga texter i ett kort som saknar engelska. */
export const cardGaps = (card: Card, form: SiteForm): number => gapsIn(card, form).filter(Boolean).length

/** Hur många synliga texter som saknar engelska. */
export const countGaps = (form: SiteForm): number => CARDS.reduce((sum, card) => sum + cardGaps(card, form), 0)

/** Det i inställningarna som ändras i ett kort. */
function cardSettings(card: Card, settings: SiteSettings): unknown {
  const texts = (keys: readonly TextKey[]) => keys.map((key) => settings.texts[key])
  switch (card) {
    case 'situation': return [settings.situation, texts(TEXT_GROUPS.situation)]
    case 'theme': return settings.theme
    case 'figure': return [settings.figure, settings.weather]
    case 'sections': return settings.sections
    case 'features': return settings.features
    case 'room': return settings.garage
    case 'hero':
    case 'about':
    case 'contact':
    case 'garage':
    case 'bike':
      return texts(TEXT_GROUPS[card])
    default: return settings.lists?.[card]
  }
}

/** Korten med ändringar som inte är sparade. */
export function changedCards(saved: SiteSettings, form: SiteForm): Card[] {
  const [before, after] = [toSettings(saved, toForm(saved)), toSettings(saved, form)]
  return CARDS.filter((card) => !same(cardSettings(card, before), cardSettings(card, after)))
}

/** Kortet där fältet finns. field är sökvägen i serverns svar, t.ex. "texts.hero.title.sv" eller "lists.lines[2].en". */
export function cardOf(field: string | null): Card | undefined {
  const path = (field ?? '').replace(/^texts\.mc\./, 'texts.').split(/[.[]/)
  const name = path[0] === 'texts' || path[0] === 'lists' ? path[1] : path[0]
  if (path[0] === 'garage') return 'room'
  return name === 'weather' ? 'figure' : CARDS.find((card) => card === name)
}

export type Done = 'saved' | 'publishedNow' | 'discarded' | 'restored'

/** Utkastet med numret på formuläret som visar det. Nytt nummer ger ett nytt formulär med de sparade värdena. */
export interface LoadedDraft {
  draft: SiteDraft
  form: number
}

/** Efter Spara och Publicera ligger formuläret kvar, så att det man hann skriva under tiden inte försvinner. */
export const afterChange = (before: LoadedDraft | undefined, draft: SiteDraft, done: Done): LoadedDraft => {
  const form = before?.form ?? 0
  return { draft, form: done === 'saved' || done === 'publishedNow' ? form : form + 1 }
}
