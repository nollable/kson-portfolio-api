import { CONTACT_LIMITS } from '../../api/contact'
import type { ContactField, ContactInput } from '../../api/types'

export const EMPTY_CONTACT: ContactInput = {
  name: '',
  email: '',
  subject: '',
  message: '',
  company: '',
  website: '',
}

/** Samma regel som backend (ContactMessage.java). */
const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\]{2,}$/

const tooLong = (max: number) => `Max ${max} tecken.`

/** Ett fel per ogiltigt fält, tomt objekt när allt är giltigt. website (honeypot) valideras aldrig. */
export function validateContact(input: ContactInput): Partial<Record<ContactField, string>> {
  const errors: Partial<Record<ContactField, string>> = {}
  const name = input.name.trim()
  const email = input.email.trim()
  const subject = input.subject.trim()
  const message = input.message.trim()
  const company = input.company.trim()

  if (!name) errors.name = 'Fyll i ditt namn.'
  else if (name.length > CONTACT_LIMITS.name) errors.name = tooLong(CONTACT_LIMITS.name)

  if (!email) errors.email = 'Fyll i din e-postadress.'
  else if (email.length > CONTACT_LIMITS.email) errors.email = tooLong(CONTACT_LIMITS.email)
  else if (!EMAIL.test(email)) errors.email = 'Det ser inte ut som en e-postadress.'

  if (!subject) errors.subject = 'Fyll i ett ämne.'
  else if (subject.length > CONTACT_LIMITS.subject) errors.subject = tooLong(CONTACT_LIMITS.subject)

  if (!message) errors.message = 'Skriv ett meddelande.'
  else if (message.length > CONTACT_LIMITS.message) errors.message = tooLong(CONTACT_LIMITS.message)

  if (company.length > CONTACT_LIMITS.company) errors.company = tooLong(CONTACT_LIMITS.company)

  return errors
}
