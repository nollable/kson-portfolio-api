import type { SectionId, SectionSetting } from '../api/types'
import { useFeatures } from './features'
import { createStore } from './store'

/** Startsidans sektioner i standardordningen. Samma id:n som SiteSettings.SECTIONS i backend. */
export const SECTIONS = ['hero', 'karta', 'projekt', 'homelab', 'om'] as const satisfies readonly SectionId[]

/** De som har ett nummer framför sin lilla rubrik, t.ex. "01 / Projekt". */
const NUMBERED: readonly SectionId[] = ['projekt', 'homelab', 'om']

/** Alla sektioner i sparad ordning. En som inte nämns syns och hamnar sist, precis som i backend. */
export function readSections(saved: SectionSetting[] | undefined): SectionSetting[] {
  const known = (saved ?? []).filter(({ id }) => SECTIONS.includes(id))
  const missing = SECTIONS.filter((id) => !known.some((section) => section.id === id))
  return [...known, ...missing.map((id) => ({ id, visible: true }))]
}

/** De sektioner som syns, i ordning. */
export const visibleSections = (sections: SectionSetting[]): SectionId[] =>
  sections.filter((section) => section.visible).map((section) => section.id)

/** Numret efter synlig ordning, "01". Dolda sektioner räknas inte. */
export const sectionNumber = (visible: SectionId[], id: SectionId): string =>
  String(visible.filter((other) => NUMBERED.includes(other)).indexOf(id) + 1).padStart(2, '0')

const store = createStore(visibleSections(readSections(undefined)))

/** Anropas av applySite. */
export const setSections = (saved: SectionSetting[] | undefined): void => store.set(visibleSections(readSections(saved)))

/** De sektioner som syns just nu, i ordning. */
export const useSections = store.useValue

/** Om robotarna går att väcka. Robotarmen ritas på kartan, så utan kartan finns de inte. */
export function useRobots(): boolean {
  const { robots } = useFeatures()
  return useSections().includes('karta') && robots
}
