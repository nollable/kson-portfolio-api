import type { Translated } from '../api/types'

/** Texten på sidans språk. Saknas den visas det andra språket, hellre än en tom rad. */
export const pick = (text: Translated, language: string): string =>
  language === 'en' ? text.en || text.sv : text.sv || text.en
