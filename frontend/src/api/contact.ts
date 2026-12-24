// Given fil (fas 6): skickar kontaktformuläret. Ändra inte i tasks.
import { ApiError } from './client'
import type { ContactInput } from './types'
import i18n from '../i18n'

/** Samma gränser som backend (ContactMessage.java). company är valfritt. */
export const CONTACT_LIMITS = {
  name: 100,
  email: 254,
  subject: 150,
  message: 5000,
  company: 100,
} as const

/** Fel från POST /api/contact, med en färdig text i message på valt språk. */
export class ContactApiError extends ApiError {
  /** Fältet som backend pekade ut, t.ex. "email" eller "turnstile". null om inget fält. */
  readonly field: string | null
  /** Sekunder tills nästa försök får göras (bara vid 429). */
  readonly retryAfterSeconds: number | null

  constructor(status: number, message: string, field: string | null = null, retryAfterSeconds: number | null = null) {
    super(status, message)
    this.field = field
    this.retryAfterSeconds = retryAfterSeconds
  }
}

function messageFor(status: number, field: string | null, retryAfterSeconds: number | null): string {
  if (status === 429) {
    const minutes = Math.max(1, Math.ceil((retryAfterSeconds ?? 3600) / 60))
    return i18n.t('contactForm.errors.rateLimit', { minutes })
  }
  if (status === 400 && field === 'turnstile') {
    return i18n.t('contactForm.errors.verification')
  }
  if (status === 400) {
    return i18n.t('contactForm.errors.invalid')
  }
  return i18n.t('contactForm.errors.failed')
}

/** Skickar formuläret. Löser upp (utan värde) när backend svarar 204, kastar annars ContactApiError. */
export async function sendContact(input: ContactInput, turnstileToken: string | null = null): Promise<void> {
  let res: Response
  try {
    res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...input, turnstileToken }),
    })
  } catch {
    throw new ContactApiError(0, messageFor(0, null, null))
  }
  if (res.ok) return
  let field: string | null = null
  let retryAfterSeconds: number | null = null
  try {
    const problem = (await res.json()) as { field?: string; retryAfterSeconds?: number }
    field = problem.field ?? null
    retryAfterSeconds = problem.retryAfterSeconds ?? null
  } catch {
    // Inget JSON-svar, statuskoden räcker.
  }
  if (retryAfterSeconds === null) {
    const header = Number(res.headers.get('Retry-After'))
    if (Number.isFinite(header) && header > 0) retryAfterSeconds = header
  }
  throw new ContactApiError(res.status, messageFor(res.status, field, retryAfterSeconds), field, retryAfterSeconds)
}
