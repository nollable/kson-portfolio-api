import type { LatestLogEntry, MotorcycleCard } from '../../../api/types'
import i18n from '../../../i18n'
import '../../../i18n/mc'

/** Talen som har ett eget ord i texterna. Större tal skrivs med siffror. */
const WORDS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'] as const

/** Den egna rubriken från admin. Annars räknas hojarna, t.ex. "Fem hojar, ett garage." Utan antal visas bara garagets namn. */
export function headingText(count: number | undefined): string {
  // Inte t(): den visar nyckeln när texten är tom.
  const own: unknown = i18n.getResource(i18n.language, 'mc', 'garage.ownHeading')
  if (typeof own === 'string' && own) return own
  if (count === undefined) return i18n.t('garage.title', { ns: 'mc' })
  const word = WORDS.find((number) => number === String(count))
  const number = word ? i18n.t(`garage.numbers.${word}`, { ns: 'mc' }) : String(count)
  return i18n.t('garage.heading', { ns: 'mc', count, number })
}

/** "Suzuki GS 1000, 1982", eller bara namnet när årsmodellen är okänd. */
export const nameWithYear = ({ name, modelYear }: MotorcycleCard): string =>
  modelYear === null ? name : `${name}, ${modelYear}`

/** På valt språk. Saknas den engelska texten visas den svenska. */
export const summaryText = ({ summary, summaryEn }: MotorcycleCard): string =>
  (i18n.language === 'en' && summaryEn) || summary

export const logTitle = ({ title, titleEn }: LatestLogEntry): string => (i18n.language === 'en' && titleEn) || title

/** "Såld 2019", eller bara "Såld" när året är okänt. */
export const soldText = ({ soldYear }: MotorcycleCard): string =>
  soldYear === null ? i18n.t('status.SOLD', { ns: 'mc' }) : i18n.t('garage.soldYear', { ns: 'mc', year: soldYear })

/** Hojens egen pixelbild, annars reservhojen med samma form. */
export const spriteUrl = ({ sprite, fallbackShape }: MotorcycleCard): string =>
  sprite?.imageUrl ?? `/sprites/mc/reserv-${fallbackShape.toLowerCase()}.png`

/** "2026-12-24" blir "24 dec. 2026". */
export const logDate = (day: string): string =>
  new Date(`${day}T00:00:00Z`)
    .toLocaleDateString(i18n.t('locale'), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
