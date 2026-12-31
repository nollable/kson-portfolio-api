import { adminRequest, json } from './admin'
import type { AdminMotorcycle, GarageSpot } from './types'

/** Det formuläret sparar. Ordningen, bilderna, pixelbilden och loggen har egna adresser. */
export type MotorcycleInput = Pick<AdminMotorcycle,
  | 'slug' | 'name' | 'modelYear' | 'summary' | 'summaryEn' | 'description' | 'descriptionEn' | 'status' | 'hidden'
  | 'acquiredYear' | 'soldYear' | 'garageSpot' | 'engineSound' | 'fuseBox' | 'specs' | 'fallbackShape'
> & {
  /** Ett inspelat ljud ur biblioteket, eller null för det enkla. */
  engineRecordingId: string | null
  /** Krävs när en hoj ändras: versionen du läste. */
  version?: number
}

const PATH = '/api/admin/motorcycles'
const motorcyclePath = (slug: string) => `${PATH}/${encodeURIComponent(slug)}`

/** Alla hojar, dolda inräknade. Garaget i ordning, sedan de sålda. */
export const listAdminMotorcycles = () => adminRequest<AdminMotorcycle[]>(PATH)

export const getAdminMotorcycle = (slug: string) => adminRequest<AdminMotorcycle>(motorcyclePath(slug))

/** Hamnar sist. 409 om slugen finns. */
export const createMotorcycle = (input: MotorcycleInput) => adminRequest<AdminMotorcycle>(PATH, json('POST', input))

/** 409 om hojen har ändrats sedan input.version. Slugen går inte att ändra. */
export const updateMotorcycle = (slug: string, input: MotorcycleInput) =>
  adminRequest<AdminMotorcycle>(motorcyclePath(slug), json('PUT', input))

/** Raderar även bilder och logg. En såld hoj behålls med status SOLD i stället. */
export const deleteMotorcycle = (slug: string) => adminRequest<void>(motorcyclePath(slug), { method: 'DELETE' })

/** Alla hojar exakt en gång. */
export const saveMotorcycleOrder = (slugs: string[]) =>
  adminRequest<void>('/api/admin/motorcycle-order', json('PUT', { slugs }))

/** Hela golvet på en gång: slugen på hojen på varje plats. En plats som saknas blir tom. */
export const saveMotorcycleSpots = (spots: Partial<Record<GarageSpot, string>>) =>
  adminRequest<void>('/api/admin/motorcycle-spots', json('PUT', { spots }))
