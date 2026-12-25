// Ren logik för de personliga breven.
import type { JobInput } from '../../api/jobs'

/** Orden som byts ut i mallen. Båda språken fungerar i båda breven. */
const FIELDS: Record<string, (job: Pick<JobInput, 'company' | 'role' | 'contactName'>) => string | null> = {
  företag: (j) => j.company, company: (j) => j.company,
  tjänst: (j) => j.role, role: (j) => j.role,
  kontaktperson: (j) => j.contactName, contact: (j) => j.contactName,
}

/** Fyller i mallen för en ansökan. Det som saknas står kvar som {tjänst}, så att det syns. */
export function fillLetter(template: string, job: Pick<JobInput, 'company' | 'role' | 'contactName'>): string {
  return template.replace(/\{([^{}\n]+)\}/g, (match, name: string) => FIELDS[name.trim().toLowerCase()]?.(job)?.trim() || match)
}

/** Det som fortfarande står inom klamrar och måste skrivas dit för hand. */
export const missingIn = (letter: string): string[] => [...new Set(letter.match(/\{[^{}\n]+\}/g) ?? [])]
