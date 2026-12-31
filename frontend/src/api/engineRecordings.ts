import { adminRequest, json } from './admin'
import type { EngineRecording } from './types'

/** Tider i sekunder in i filen. */
export type LoopTimes = Pick<EngineRecording, 'start' | 'loopStart' | 'loopEnd'>

export type EngineRecordingInput = LoopTimes & Pick<EngineRecording, 'name' | 'volume' | 'credit' | 'sourceUrl' | 'version'> & {
  /** null när ljudet inte har något gaspådrag. */
  revStart: number | null
  revEnd: number | null
}

const PATH = '/api/admin/engine-recordings'

function form(file: File, values: Record<string, string | number>): FormData {
  const data = new FormData()
  data.append('file', file)
  for (const [name, value] of Object.entries(values)) data.append(name, String(value))
  return data
}

/** Alla ljud, i bokstavsordning. */
export const listEngineRecordings = () => adminRequest<EngineRecording[]>(PATH)

export const addEngineRecording = (file: File, name: string, times: LoopTimes, volume: number) =>
  adminRequest<EngineRecording>(PATH, { method: 'POST', body: form(file, { name, ...times, volume }) })

/** 409 om ljudet har ändrats sedan input.version. */
export const updateEngineRecording = (id: string, input: EngineRecordingInput) =>
  adminRequest<EngineRecording>(`${PATH}/${id}`, json('PUT', input))

/** Alla hojar som har ljudet får det nya. */
export const replaceEngineAudio = (id: string, file: File, times: LoopTimes) =>
  adminRequest<EngineRecording>(`${PATH}/${id}/audio`, { method: 'PUT', body: form(file, { ...times }) })

/** Lägger till gaspådraget, eller byter det som finns. */
export const putEngineRev = (id: string, file: File, start: number, end: number) =>
  adminRequest<EngineRecording>(`${PATH}/${id}/rev`, { method: 'PUT', body: form(file, { start, end }) })

export const deleteEngineRev = (id: string) => adminRequest<EngineRecording>(`${PATH}/${id}/rev`, { method: 'DELETE' })

/** Hojarna som hade ljudet får tillbaka sitt enkla ljud. */
export const deleteEngineRecording = (id: string) => adminRequest<void>(`${PATH}/${id}`, { method: 'DELETE' })
