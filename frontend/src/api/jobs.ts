import { adminRequest, json } from './admin'

/** I den ordning de visas på tavlan. SENT visas som GHOSTED när det gått för lång tid utan svar. */
export const JOB_STATUSES = ['SENT', 'REPLIED', 'INTERVIEW', 'OFFER', 'REJECTED', 'GHOSTED', 'WITHDRAWN'] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const WORK_MODES = ['ONSITE', 'HYBRID', 'REMOTE'] as const
export type WorkMode = (typeof WORK_MODES)[number]

/** Speglar JobRequest.java. Bara company och appliedOn krävs. */
export interface JobInput {
  company: string
  role: string | null
  url: string | null
  source: string | null
  /** yyyy-mm-dd */
  appliedOn: string
  location: string | null
  workMode: WorkMode | null
  contactName: string | null
  contactEmail: string | null
  contactPhone: string | null
  technologies: string[]
  salary: string | null
  cvVersion: string | null
  notes: string | null
  /** null i listan, texterna är långa. */
  adText: string | null
  /** Det personliga brevet. null i listan, som adText. */
  letter: string | null
  nextStep: string | null
  nextStepOn: string | null
  /** 1 till 5 */
  rating: number | null
  /** Koden på den spårbara länken som skickades med. */
  linkCode: string | null
}

/** Speglar JobResponse.java. */
export interface Job extends JobInput {
  id: number
  status: JobStatus
  statusOn: string
  /** Alla statusar ansökan har haft. */
  reached: JobStatus[]
  /** Dagen för det första svaret, null utan svar. */
  repliedOn: string | null
  /** ISO-tid, null när ingen intervju är inbokad. */
  nextInterview: string | null
}

export interface JobEvent {
  id: number
  status: JobStatus
  on: string
  note: string | null
}

export interface InterviewInput {
  /** ISO-tid */
  startsAt: string
  kind: string | null
  place: string | null
  notes: string | null
}

export interface Interview extends InterviewInput {
  id: number
}

/** En ansökan med historiken, äldst först, och intervjuerna. */
export interface JobFile {
  job: Job
  events: JobEvent[]
  interviews: Interview[]
}

export interface JobImportResult {
  imported: number
  skipped: number
  notes: string[]
}

const PATH = '/api/admin/jobs'

export const listJobs = () => adminRequest<Job[]>(PATH)
export const getJob = (id: number) => adminRequest<JobFile>(`${PATH}/${id}`)
export const createJob = (input: JobInput) => adminRequest<JobFile>(PATH, json('POST', input))
export const updateJob = (id: number, input: JobInput) => adminRequest<JobFile>(`${PATH}/${id}`, json('PUT', input))
export const deleteJob = (id: number) => adminRequest<void>(`${PATH}/${id}`, { method: 'DELETE' })

/** on null betyder i dag. */
export const setJobStatus = (id: number, status: JobStatus, on: string | null = null, note: string | null = null) =>
  adminRequest<JobFile>(`${PATH}/${id}/status`, json('POST', { status, on, note }))

export const deleteJobEvent = (id: number, eventId: number) =>
  adminRequest<JobFile>(`${PATH}/${id}/events/${eventId}`, { method: 'DELETE' })

export const addInterview = (id: number, input: InterviewInput) =>
  adminRequest<JobFile>(`${PATH}/${id}/interviews`, json('POST', input))
export const updateInterview = (id: number, interviewId: number, input: InterviewInput) =>
  adminRequest<JobFile>(`${PATH}/${id}/interviews/${interviewId}`, json('PUT', input))
export const deleteInterview = (id: number, interviewId: number) =>
  adminRequest<JobFile>(`${PATH}/${id}/interviews/${interviewId}`, { method: 'DELETE' })

export const JOB_SHEET_URL = '/api/admin/job-sheet'

/** Läser in ett Excel-ark. Rader som redan finns hoppas över. */
export function importJobs(file: File): Promise<JobImportResult> {
  const form = new FormData()
  form.append('file', file)
  return adminRequest<JobImportResult>(JOB_SHEET_URL, { method: 'POST', body: form })
}

export type LetterLanguage = 'sv' | 'en'

/** De generella breven, tomma när inget är skrivet. */
export type Letters = Record<LetterLanguage, string>

export const getLetters = () => adminRequest<Letters>('/api/admin/job-letters')
export const saveLetter = (language: LetterLanguage, text: string) =>
  adminRequest<Letters>(`/api/admin/job-letters/${language}`, json('PUT', { text }))
