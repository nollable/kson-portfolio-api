import type { SiteLists, TimelineItem, Translated } from '../api/types'
import en from '../i18n/locales/en.json'
import sv from '../i18n/locales/sv.json'
import { createStore } from './store'

const keys = <T extends object>(texts: T) => Object.keys(texts) as (keyof T)[]

/** Listorna som gäller när inget är ändrat, i samma ordning som i sv.json. */
export const STANDARD_LISTS = {
  timeline: keys(sv.about.timeline).map((id): TimelineItem => {
    const [s, e] = [sv.about.timeline[id], en.about.timeline[id]]
    return { when: { sv: s.when, en: e.when }, title: { sv: s.title, en: e.title }, text: { sv: s.text, en: e.text } }
  }),
  offline: keys(sv.about.offline).map((id): Translated => ({ sv: sv.about.offline[id], en: en.about.offline[id] })),
  lines: keys(sv.contact.lines).map((id): Translated => ({ sv: sv.contact.lines[id], en: en.contact.lines[id] })),
}

export type Lists = typeof STANDARD_LISTS

/** En lista som saknas är standardlistan. En tom lista är tom. */
export function readLists(saved: SiteLists | undefined): Lists {
  return {
    timeline: saved?.timeline ?? STANDARD_LISTS.timeline,
    offline: saved?.offline ?? STANDARD_LISTS.offline,
    lines: saved?.lines ?? STANDARD_LISTS.lines,
  }
}

const store = createStore(readLists(undefined))

/** Anropas av applySite. */
export const setLists = (saved: SiteLists | undefined): void => store.set(readLists(saved))

export const useLists = store.useValue
