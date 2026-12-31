import { useTranslation } from 'react-i18next'

/** "3,75 s", på sidans språk. */
export function useSeconds(): (seconds: number) => string {
  const { i18n } = useTranslation()
  const format = new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return (seconds) => `${format.format(seconds)} s`
}
