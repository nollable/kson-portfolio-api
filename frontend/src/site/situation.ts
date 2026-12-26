import { useTranslation } from 'react-i18next'
import type { Situation, SituationType } from '../api/types'
import { useNow } from '../hooks/useNow'
import { createStore } from './store'
import { pick } from './translated'

/** Samma val som SituationType i backend. */
export const SITUATIONS = ['JOB_SEEKING', 'INTERNSHIP', 'EMPLOYED', 'VACATION', 'CUSTOM'] as const

export const STANDARD_SITUATION: Situation = { type: 'JOB_SEEKING', until: null, then: null, custom: null }

const swedishDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit',
})

/** Dagens datum i Sverige, "2026-12-31", var besökaren än är. */
export function dayInSweden(now: number): string {
  const part = Object.fromEntries(swedishDay.formatToParts(now).map((p) => [p.type, p.value]))
  return `${part.year}-${part.month}-${part.day}`
}

/** Vad som gäller just nu. Slutdatumet är sista dagen, så bytet sker dagen efter. */
export function currentSituation({ type, until, then }: Situation, now: number): SituationType {
  // Datum på formen ÅÅÅÅ-MM-DD går att jämföra som text.
  return until && dayInSweden(now) > until ? then ?? STANDARD_SITUATION.type : type
}

const store = createStore(STANDARD_SITUATION)

/** Anropas av applySite. */
export const setSituation = (saved: Situation | undefined): void => store.set(saved ?? STANDARD_SITUATION)

/** Etiketten i hero och kontaktkortet, och meningen under namnet. Byter själv även om sidan står öppen över midnatt. */
export function useSituation(): { label: string; line: string } {
  const { t, i18n } = useTranslation()
  const situation = store.useValue()
  const type = currentSituation(situation, useNow(60_000))
  if (type !== 'CUSTOM') return { label: t(`situation.${type}.label`), line: t(`situation.${type}.line`) }
  const custom = situation.custom ? pick(situation.custom, i18n.language) : ''
  return { label: custom, line: custom }
}
