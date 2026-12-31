import { adminRequest, json } from './admin'
import type { SoundClip } from './types'

/** Tider i sekunder in i filen. */
export type LoopTimes = Pick<SoundClip, 'start' | 'loopStart' | 'loopEnd'>

export type NewSound = LoopTimes & Pick<SoundClip, 'name' | 'category' | 'placement' | 'volume' | 'credit' | 'sourceUrl'>

export type SoundInput = NewSound & Pick<SoundClip, 'version'> & {
  /** null när ljudet inte har något gaspådrag. */
  revStart: number | null
  revEnd: number | null
}

const PATH = '/api/admin/sounds'

function form(file: File, values: Record<string, string | number | null>): FormData {
  const data = new FormData()
  data.append('file', file)
  for (const [name, value] of Object.entries(values)) if (value !== null) data.append(name, String(value))
  return data
}

/** Alla ljud, i bokstavsordning. */
export const listSounds = () => adminRequest<SoundClip[]>(PATH)

export const addSound = (file: File, sound: NewSound) =>
  adminRequest<SoundClip>(PATH, { method: 'POST', body: form(file, { ...sound }) })

/** 409 om ljudet har ändrats sedan input.version. */
export const updateSound = (id: string, input: SoundInput) =>
  adminRequest<SoundClip>(`${PATH}/${id}`, json('PUT', input))

/** Alla hojar som har ljudet får det nya. */
export const replaceAudio = (id: string, file: File, times: LoopTimes) =>
  adminRequest<SoundClip>(`${PATH}/${id}/audio`, { method: 'PUT', body: form(file, { ...times }) })

/** Lägger till gaspådraget, eller byter det som finns. */
export const putRev = (id: string, file: File, start: number, end: number) =>
  adminRequest<SoundClip>(`${PATH}/${id}/rev`, { method: 'PUT', body: form(file, { start, end }) })

export const deleteRev = (id: string) => adminRequest<SoundClip>(`${PATH}/${id}/rev`, { method: 'DELETE' })

/** Hojarna som hade ljudet får tillbaka sitt enkla ljud. */
export const deleteSound = (id: string) => adminRequest<void>(`${PATH}/${id}`, { method: 'DELETE' })
