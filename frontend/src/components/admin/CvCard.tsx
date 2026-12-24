import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { CV_URL } from '../../hooks/useCv'
import { useCvAdmin } from './useCvAdmin'

export default function CvCard() {
  const { t } = useTranslation('admin')
  const cv = useCvAdmin()

  return (
    <section className="admin-card cv-card">
      <div>
        <h2>CV</h2>
        <p>{cv.statusText}</p>
        {cv.error && <p className="error">{cv.error}</p>}
      </div>
      <div className="cv-actions">
        {cv.available && (
          <a className="ap-btn" href={CV_URL} target="_blank" rel="noreferrer">{t('cv.view')}</a>
        )}
        <label className="ap-btn primary ap-upload" aria-busy={cv.busy}>
          {cv.busy ? t('cv.uploading') : cv.available ? t('cv.replace') : t('cv.upload')}
          <input type="file" className="ap-file" accept="application/pdf" disabled={cv.busy} onChange={cv.onFile} />
        </label>
        {cv.available && (
          <button type="button" className="ap-btn danger" disabled={cv.busy} onClick={cv.remove}>{t('common.remove')}</button>
        )}
      </div>
    </section>
  )
}
