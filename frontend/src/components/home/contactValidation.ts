import { CONTACT_LIMITS } from '../../api/contact'
import type { ContactField, ContactInput } from '../../api/types'
import i18n from '../../i18n'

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

const tooLong = (max: number) => i18n.t('contactForm.errors.tooLong', { max })

/** Ett fel per ogiltigt fält, tomt objekt när allt är giltigt. website (honeypot) valideras aldrig. */
export function validateContact(input: ContactInput): Partial<Record<ContactField, string>> {
  const errors: Partial<Record<ContactField, string>> = {}
  const name = input.name.trim()
  const email = input.email.trim()
  const subject = input.subject.trim()
  const message = input.message.trim()
  const company = input.company.trim()

  if (!name) errors.name = i18n.t('contactForm.errors.name')
  else if (name.length > CONTACT_LIMITS.name) errors.name = tooLong(CONTACT_LIMITS.name)

  if (!email) errors.email = i18n.t('contactForm.errors.email')
  else if (email.length > CONTACT_LIMITS.email) errors.email = tooLong(CONTACT_LIMITS.email)
  else if (!EMAIL.test(email)) errors.email = i18n.t('contactForm.errors.emailFormat')

  if (!subject) errors.subject = i18n.t('contactForm.errors.subject')
  else if (subject.length > CONTACT_LIMITS.subject) errors.subject = tooLong(CONTACT_LIMITS.subject)

  if (!message) errors.message = i18n.t('contactForm.errors.message')
  else if (message.length > CONTACT_LIMITS.message) errors.message = tooLong(CONTACT_LIMITS.message)

  if (company.length > CONTACT_LIMITS.company) errors.company = tooLong(CONTACT_LIMITS.company)

  return errors
}
