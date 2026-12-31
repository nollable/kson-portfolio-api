import type { MotorcycleCard } from '../api/types'

/** En hoj för testerna. */
export const testBike = (slug: string, own: Partial<MotorcycleCard> = {}): MotorcycleCard => ({
  slug, name: slug, modelYear: null, summary: 'Text', summaryEn: '', status: 'RIDING', acquiredYear: null, soldYear: null,
  garageSpot: null, engineSound: 'NONE', engineRecording: null, fallbackShape: 'NAKED', sprite: null, ...own,
})
