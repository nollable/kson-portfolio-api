import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

/** Flikens titel medan sidan är öppen. null väntar, t.ex. tills hojen har laddats. */
export function usePageTitle(title: string | null): void {
  const { i18n } = useTranslation()
  const { language } = i18n
  // language: ett språkbyte sätter tillbaka standardtiteln (i18n/index.ts), även när titeln är likadan på båda språken.
  useEffect(() => {
    if (!title) return
    document.title = `${title} · kson.nu`
    return () => {
      document.title = i18n.t('meta.title')
    }
  }, [title, language, i18n])
}
