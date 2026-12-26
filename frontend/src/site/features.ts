import { useSyncExternalStore } from 'react'

/** Delarna som går att stänga av i admin. Samma namn som SiteSettings.FEATURES i backend. */
export const FEATURES = ['terminal', 'robots', 'overclock', 'game', 'outages', 'deploys', 'uptime', 'visitors'] as const

export type Feature = (typeof FEATURES)[number]
export type Features = Record<Feature, boolean>

/** Alla delar med på eller av. En del som inte nämns är på, så att äldre versioner ser ut som förut. */
export function readFeatures(saved: Partial<Features> | undefined): Features {
  return Object.fromEntries(FEATURES.map((name) => [name, saved?.[name] ?? true])) as Features
}

let current = readFeatures(undefined)
const listeners = new Set<() => void>()

/** Anropas av applySite när inställningarna har hämtats eller publicerats. */
export function setFeatures(saved: Partial<Features> | undefined): void {
  current = readFeatures(saved)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const snapshot = () => current

/** Vad som är på just nu. Ritar om när det ändras. */
export const useFeatures = (): Features => useSyncExternalStore(subscribe, snapshot, snapshot)
