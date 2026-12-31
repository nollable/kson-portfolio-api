import type { MotorcycleInput } from '../../../api/adminMotorcycles'
import type { AdminMotorcycle, EngineSound, FallbackShape, GarageSpot, MotorcycleStatus, Translated } from '../../../api/types'
import { newRow, type Row } from '../site/siteForm'

export const STATUSES = ['RIDING', 'DONE', 'IN_PROGRESS', 'RENOVATING', 'PLANNED', 'SOLD'] as const satisfies MotorcycleStatus[]
export const SHAPES = ['CHOPPER', 'NAKED', 'SPORT'] as const satisfies FallbackShape[]

/** Samma gräns som MotorcycleDetails.MAX_SPECS i backend. */
export const MAX_SPECS = 12

export interface SpecFields {
  label: Translated
  value: Translated
}

/** Formulärets värden. Åren är text, som i fälten. */
export interface MotorcycleForm {
  name: string
  slug: string
  modelYear: string
  summary: string
  summaryEn: string
  description: string
  descriptionEn: string
  status: MotorcycleStatus
  hidden: boolean
  acquiredYear: string
  soldYear: string
  garageSpot: GarageSpot | null
  engineSound: EngineSound
  engineRecordingId: string | null
  fuseBox: boolean
  specs: Row<SpecFields>[]
  fallbackShape: FallbackShape
}

export const EMPTY_FORM: MotorcycleForm = {
  name: '',
  slug: '',
  modelYear: '',
  summary: '',
  summaryEn: '',
  description: '',
  descriptionEn: '',
  status: 'IN_PROGRESS',
  hidden: false,
  acquiredYear: '',
  soldYear: '',
  garageSpot: null,
  engineSound: 'NONE',
  engineRecordingId: null,
  fuseBox: false,
  specs: [],
  fallbackShape: 'NAKED',
}

export const emptySpec = (): SpecFields => ({ label: { sv: '', en: '' }, value: { sv: '', en: '' } })

const yearText = (year: number | null) => (year === null ? '' : String(year))
const toYear = (text: string) => (text.trim() === '' ? null : Number(text))

export function toForm(bike: AdminMotorcycle): MotorcycleForm {
  const { name, slug, summary, summaryEn, description, descriptionEn, status, hidden, garageSpot, engineSound, fuseBox,
    fallbackShape } = bike
  return {
    name, slug, summary, summaryEn, description, descriptionEn, status, hidden, garageSpot, engineSound, fuseBox, fallbackShape,
    engineRecordingId: bike.engineRecording?.id ?? null,
    modelYear: yearText(bike.modelYear),
    acquiredYear: yearText(bike.acquiredYear),
    soldYear: yearText(bike.soldYear),
    specs: bike.specs.map((row) => newRow({
      label: { sv: row.label, en: row.labelEn }, value: { sv: row.value, en: row.valueEn },
    })),
  }
}

/** Försäljningsåret hör bara till en såld hoj, så det töms när statusen blir en annan. */
export const withStatus = (form: MotorcycleForm, status: MotorcycleStatus): MotorcycleForm =>
  ({ ...form, status, soldYear: status === 'SOLD' ? form.soldYear : '' })

/** Kryssrutan för lyften. Hojen får tillbaka platsen den hade när formuläret öppnades om krysset tas bort igen. */
export const withLift = (form: MotorcycleForm, onLift: boolean, before: GarageSpot | null): MotorcycleForm =>
  ({ ...form, garageSpot: onLift ? 'LIFT' : before === 'LIFT' ? null : before })

/** version är den man läste, och saknas för en ny hoj. */
export function toInput(form: MotorcycleForm, version?: number): MotorcycleInput {
  return {
    slug: form.slug.trim(),
    name: form.name.trim(),
    modelYear: toYear(form.modelYear),
    summary: form.summary.trim(),
    summaryEn: form.summaryEn.trim(),
    description: form.description,
    descriptionEn: form.descriptionEn,
    status: form.status,
    hidden: form.hidden,
    acquiredYear: toYear(form.acquiredYear),
    soldYear: toYear(form.soldYear),
    garageSpot: form.garageSpot,
    engineSound: form.engineSound,
    engineRecordingId: form.engineRecordingId,
    fuseBox: form.fuseBox,
    specs: form.specs.map(({ value: { label, value } }) => ({
      label: label.sv.trim(), labelEn: label.en.trim(), value: value.sv.trim(), valueEn: value.en.trim(),
    })),
    fallbackShape: form.fallbackShape,
    version,
  }
}

/** Snabbknappen "Markera som såld". Året fylls i efteråt i formuläret, om det är känt. */
export const asSold = (bike: AdminMotorcycle): MotorcycleInput =>
  toInput(withStatus(toForm(bike), 'SOLD'), bike.version)

/** "Suzuki GS 550" blir "suzuki-gs-550". å, ä och ö blir a, a och o. */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
}
