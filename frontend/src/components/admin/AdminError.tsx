import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { ApiError } from '../../api/client'

/** Felrad för adminsidorna. 401 betyder att Cloudflare Access-inloggningen saknas eller har gått ut. */
export default function AdminError({ error, what }: { error: Error; what: string }) {
  const { t } = useTranslation('admin')
  if (error instanceof ApiError && error.status === 401) {
    return (
      <p className="error">
        {t('errors.expired')}{' '}
        <a href={window.location.pathname} onClick={() => window.location.reload()}>{t('errors.reload')}</a>{' '}
        {t('errors.again')}
      </p>
    )
  }
  return <p className="error">{t('errors.could', { what, message: error.message })}</p>
}
