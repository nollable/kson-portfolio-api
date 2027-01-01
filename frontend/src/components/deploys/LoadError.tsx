import { useTranslation } from 'react-i18next'

/** Går delen inte att hämta, till exempel för att en ny version lagts ut, visas en rad i stället för en trasig sida. */
export default function LoadError() {
  const { t } = useTranslation()
  return <p className="muted">{t('deploys.viewFailed')}</p>
}
