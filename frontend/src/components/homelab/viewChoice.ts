// Vilken vy som gäller: den från startsidans inställningar, eller besökarens egen när det är tillåtet att byta.
import type { DeployView, HomelabSettings, HomelabView } from '../../api/types'
import { isPreview } from '../../site/site'
import { createStore } from '../../site/store'
import { trackClick } from '../../api/stats'

export const HOMELAB_VIEWS: readonly HomelabView[] = ['GAUGES', 'RACK', 'TERMINAL', 'CURVES', 'PIXEL', 'TILES', 'TACHO', 'ORBIT']
export const DEPLOY_VIEWS: readonly DeployView[] = ['ROCKETS', 'PIPELINE', 'LAUNCH', 'CALENDAR', 'LOG', 'CONTAINERS']

export const VIEW_KEY = 'homelab-view'
export const DEPLOY_VIEW_KEY = 'homelab-deploy-view'

function oneOf<T extends string>(list: readonly T[], value: unknown): T | null {
  return list.find((item) => item === value) ?? null
}

export function readHomelabSettings(saved: Partial<HomelabSettings> | undefined): HomelabSettings {
  return {
    view: oneOf(HOMELAB_VIEWS, saved?.view) ?? 'GAUGES',
    deployView: oneOf(DEPLOY_VIEWS, saved?.deployView) ?? 'ROCKETS',
    visitorsCanSwitch: saved?.visitorsCanSwitch === true,
  }
}

const settings = createStore(readHomelabSettings(undefined))
/** Det besökaren har valt sedan sidan laddades. */
const clicked = createStore<{ view: HomelabView | null; deployView: DeployView | null }>({ view: null, deployView: null })
let current = { view: null as HomelabView | null, deployView: null as DeployView | null }

/** Anropas av applySite när inställningarna har hämtats eller publicerats. */
export function setHomelabSettings(saved: Partial<HomelabSettings> | undefined): void {
  settings.set(readHomelabSettings(saved))
}

/** Blockerad lagring får aldrig stoppa sidan: då finns inget sparat val. En förhandsvisning visar utkastet, inte det sparade valet. */
function stored<T extends string>(key: string, list: readonly T[]): T | null {
  if (isPreview()) return null
  try {
    return oneOf(list, localStorage.getItem(key))
  } catch {
    return null
  }
}

function choose(key: string, value: string, next: typeof current): void {
  current = next
  clicked.set(next)
  try {
    localStorage.setItem(key, value)
  } catch {
    // Valet gäller bara den här sidvisningen.
  }
}

const after = <T,>(list: readonly T[], value: T): T => list[(list.indexOf(value) + 1) % list.length]

export interface ViewChoice<T> {
  view: T
  canSwitch: boolean
  /** Byter till nästa vy i listan. */
  next: () => void
}

export function useViewChoice(): ViewChoice<HomelabView> {
  const { view, visitorsCanSwitch } = settings.useValue()
  const picked = clicked.useValue().view
  const shown = (visitorsCanSwitch && (picked ?? stored(VIEW_KEY, HOMELAB_VIEWS))) || view
  const next = () => {
    const value = after(HOMELAB_VIEWS, shown)
    trackClick('fun:view:machines')
    choose(VIEW_KEY, value, { ...current, view: value })
  }
  return { view: shown, canSwitch: visitorsCanSwitch, next }
}

/** Deployvyerna (components/deploys) läser view härifrån. Knappen ritas av HomelabSection. */
export function useDeployViewChoice(): ViewChoice<DeployView> {
  const { deployView, visitorsCanSwitch } = settings.useValue()
  const picked = clicked.useValue().deployView
  const shown = (visitorsCanSwitch && (picked ?? stored(DEPLOY_VIEW_KEY, DEPLOY_VIEWS))) || deployView
  const next = () => {
    const value = after(DEPLOY_VIEWS, shown)
    trackClick('fun:view:deploys')
    choose(DEPLOY_VIEW_KEY, value, { ...current, deployView: value })
  }
  return { view: shown, canSwitch: visitorsCanSwitch, next }
}
