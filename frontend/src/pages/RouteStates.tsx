import { useTranslation } from 'react-i18next'

/** Medan en adminsidas kod hämtas vid direktbesök. */
export function PageLoading() {
  const { t } = useTranslation()
  return <p className="container muted">{t('common.loading')}</p>
}

export function NotFound() {
  const { t } = useTranslation()
  return <p className="container">{t('app.notFound')}</p>
}

/** Något kraschade, eller så har sajten uppdaterats sedan fliken öppnades och den gamla koden är borta. */
export function AppError() {
  const { t } = useTranslation()
  return (
    <div className="container project-state">
      <p>{t('app.error')}</p>
      <button type="button" className="px-btn" onClick={() => window.location.reload()}>{t('app.reload')}</button>
    </div>
  )
}
