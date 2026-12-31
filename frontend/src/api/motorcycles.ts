import { get } from './client'
import type { LatestLogEntry, MotorcycleCard, MotorcycleDetail, SoundClip } from './types'

/** Garaget i ordning, sedan de sålda. Dolda hojar är aldrig med. */
export const getMotorcycles = () => get<MotorcycleCard[]>('/api/motorcycles')

/** 404 om hojen saknas eller är dold. */
export const getMotorcycle = (slug: string) =>
  get<MotorcycleDetail>(`/api/motorcycles/${encodeURIComponent(slug)}`)

/** Senaste ur byggloggen, nyast först. Högst 10. */
export const getLatestLog = (limit = 3) => get<LatestLogEntry[]>(`/api/motorcycle-log?limit=${limit}`)

/** Musiken, effekterna och miljöljuden i garaget. Motorerna kommer med hojarna. */
export const getGarageSounds = () => get<SoundClip[]>('/api/garage-sounds')
