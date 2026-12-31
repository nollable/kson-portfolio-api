import { createStore } from './store'

/** Delarna som går att stänga av i admin. Samma namn som SiteSettings.FEATURES i backend. */
export const FEATURES = ['terminal', 'robots', 'overclock', 'game', 'outages', 'deploys', 'uptime', 'visitors', 'scene', 'decor', 'mc'] as const

export type Feature = (typeof FEATURES)[number]
export type Features = Record<Feature, boolean>

/** Alla delar med på eller av. En del som inte nämns är på, så att äldre versioner ser ut som förut. */
export function readFeatures(saved: Partial<Features> | undefined): Features {
  return Object.fromEntries(FEATURES.map((name) => [name, saved?.[name] ?? true])) as Features
}

const store = createStore(readFeatures(undefined))

/** Anropas av applySite när inställningarna har hämtats eller publicerats. */
export const setFeatures = (saved: Partial<Features> | undefined): void => store.set(readFeatures(saved))

/** Vad som är på just nu. Ritar om när det ändras. */
export const useFeatures = store.useValue
