import type { AdminMotorcycle } from '../../../api/types'

/** En hoj till testerna. */
export const adminBike = (slug: string, own: Partial<AdminMotorcycle> = {}): AdminMotorcycle => ({
  slug, name: slug, modelYear: null, summary: 'Svensk text', summaryEn: '', status: 'RIDING', acquiredYear: null,
  soldYear: null, garageSpot: null, engineSound: 'NONE', engineRecording: null, fallbackShape: 'NAKED', sprite: null, description: '',
  descriptionEn: '', fuseBox: false, specs: [], images: [], log: [], hidden: false, sortOrder: 0, version: 3,
  createdAt: '2026-01-01T10:00:00Z', updatedAt: '2026-01-01T10:00:00Z', ...own,
})
