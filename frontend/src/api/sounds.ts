import { adminRequest, json } from './admin'
import type { SoundClip, SoundPart } from './types'

/** Tider i sekunder in i filen. */
export type LoopTimes = Pick<SoundClip, 'start' | 'startEnd' | 'loopStart' | 'loopEnd'>

export type NewSound = LoopTimes & Pick<SoundClip, 'name' | 'category' | 'placement' | 'volume' | 'credit' | 'sourceUrl' | 'rev' | 'leave'>

export type SoundInput = NewSound & Pick<SoundClip, 'version'>

const PATH = '/api/admin/sounds'

function form(file: File, values: Record<string, string | number | null>): FormData {
  const data = new FormData()
  data.append('file', file)
  for (const [name, value] of Object.entries(values)) if (value !== null) data.append(name, String(value))
  return data
}

/** Alla ljud, i bokstavsordning. */
export const listSounds = () => adminRequest<SoundClip[]>(PATH)

/** Delarna av en motor ligger i samma fil. */
export const addSound = (file: File, { rev, leave, ...sound }: NewSound) => adminRequest<SoundClip>(PATH, {
  method: 'POST',
  body: form(file, {
    ...sound, revStart: rev?.start ?? null, revEnd: rev?.end ?? null, leaveStart: leave?.start ?? null, leaveEnd: leave?.end ?? null,
  }),
})

/** 409 om ljudet har ändrats sedan input.version. */
export const updateSound = (id: string, input: SoundInput) =>
  adminRequest<SoundClip>(`${PATH}/${id}`, json('PUT', input))

/** Alla hojar som har ljudet får det nya. Delarna som låg i den gamla filen försvinner. */
export const replaceAudio = (id: string, file: File, times: LoopTimes) =>
  adminRequest<SoundClip>(`${PATH}/${id}/audio`, { method: 'PUT', body: form(file, { ...times }) })

/** Ger en del av en motor en egen fil, när den saknas i motorns. */
export const putPart = (id: string, part: 'REV' | 'LEAVE', file: File, { start, end }: Omit<SoundPart, 'audioUrl'>) =>
  adminRequest<SoundClip>(`${PATH}/${id}/parts/${part}`, { method: 'PUT', body: form(file, { start, end }) })

/** Hojarna som hade ljudet får tillbaka sitt enkla ljud. */
export const deleteSound = (id: string) => adminRequest<void>(`${PATH}/${id}`, { method: 'DELETE' })
