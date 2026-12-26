import type { Theme } from '../api/types'
import { useNow } from '../hooks/useNow'
import { dayInSweden } from './situation'
import { createStore } from './store'

/** Alla teman utom det neutrala. Samma namn som i themes.css och SiteSettingsRules.THEMES i backend. */
export const THEMES = [
  'spring', 'summer', 'autumn', 'winter', 'halloween', 'lucia', 'christmas', 'new-year', 'easter', 'midsummer',
] as const

/** null i stället för ett namn är det neutrala temat. */
export type ThemeName = (typeof THEMES)[number]

export const STANDARD_THEME: Theme = { mode: 'AUTO', name: null }

const DAY_MS = 86_400_000

/** Påskdagen som UTC-midnatt, med den gregorianska formeln (Meeus/Jones/Butcher). */
function easterSunday(year: number): number {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114
  return Date.UTC(year, Math.floor(f / 31) - 1, (f % 31) + 1)
}

/** Midsommarafton som UTC-midnatt: fredagen mellan 19 och 25 juni. */
function midsummerEve(year: number): number {
  const first = Date.UTC(year, 5, 19)
  const friday = 5
  return first + ((friday - new Date(first).getUTCDay() + 7) % 7) * DAY_MS
}

/** Årstiden efter månad: vår mars-maj, sommar juni-augusti, höst september-november, vinter december-februari. */
function season(month: number): ThemeName {
  if (month >= 3 && month <= 5) return 'spring'
  if (month >= 6 && month <= 8) return 'summer'
  return month >= 9 && month <= 11 ? 'autumn' : 'winter'
}

/** Temat för en dag, "2026-12-24". Högtider går före årstiden. Samma perioder står i admin (site.theme.periods). */
export function themeOn(day: string): ThemeName {
  const [year, month, date] = day.split('-').map(Number)
  const today = Date.UTC(year, month - 1, date)
  const within = (start: number, days: number) => today >= start && today < start + days * DAY_MS
  const inDecember = (from: number, to: number) => month === 12 && date >= from && date <= to

  if (inDecember(31, 31) || (month === 1 && date === 1)) return 'new-year'
  if (inDecember(13, 13)) return 'lucia'
  if (inDecember(14, 30)) return 'christmas'
  if (month === 10 && date >= 25) return 'halloween'
  // Skärtorsdag till och med annandag påsk.
  if (within(easterSunday(year) - 3 * DAY_MS, 5)) return 'easter'
  // Midsommarafton till och med söndagen.
  if (within(midsummerEve(year), 3)) return 'midsummer'
  return season(month)
}

const isTheme = (name: string | null): name is ThemeName => THEMES.some((theme) => theme === name)

/** Temat som gäller nu enligt inställningen, eller null för det neutrala. */
export function currentTheme({ mode, name }: Theme, now: number): ThemeName | null {
  if (mode === 'AUTO') return themeOn(dayInSweden(now))
  return mode === 'FIXED' && isTheme(name) ? name : null
}

// Neutralt tills inställningarna har hämtats, och om de inte går att hämta.
const store = createStore<Theme>({ mode: 'NEUTRAL', name: null })

/** Anropas av applySite. */
export const setTheme = (saved: Theme | undefined): void => store.set(saved ?? STANDARD_THEME)

/** Temat man provar i förhandsvisningen, eller null för det som är inställt. Sparas aldrig. */
const tried = createStore<Theme | null>(null)
export const tryTheme = tried.set
export const useTriedTheme = tried.useValue

/**
 * Temat som visas just nu, eller null för det neutrala. Byter själv även om sidan står öppen över midnatt.
 * setting är för admin, där figuren ska följa formuläret i stället för det som är publicerat.
 */
export function useTheme(setting?: Theme): ThemeName | null {
  const chosen = store.useValue()
  const trying = tried.useValue()
  return currentTheme(setting ?? trying ?? chosen, useNow(60_000))
}
