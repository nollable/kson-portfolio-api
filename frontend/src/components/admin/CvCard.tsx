import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import type { CvLanguage } from '../../api/admin'
import { cvUrl } from '../../hooks/useCv'
import { useCvAdmin } from './useCvAdmin'

/** Ett CV per språk. Besökaren får det som hör till språket på sidan, eller det andra om det saknas. */
export default function CvCard() {
  const { t } = useTranslation('admin')
  return (
    <section className="admin-card">
      <h2>CV</h2>
      <CvRow language="sv" name={t('cv.sv')} />
      <CvRow language="en" name={t('cv.en')} />
    </section>
  )
}

function CvRow({ language, name }: { language: CvLanguage; name: string }) {
  const { t } = useTranslation('admin')
  const cv = useCvAdmin(language)
  return (
    <div className="cv-card">
      <div>
        <p><strong>{name}</strong> <span className="muted">{cv.statusText}</span></p>
        {cv.error && <p className="error">{cv.error}</p>}
      </div>
      <div className="cv-actions">
        {cv.available && (
          <a className="ap-btn" href={cvUrl(language)} target="_blank" rel="noreferrer">{t('cv.view')}</a>
        )}
        <label className="ap-btn primary ap-upload" aria-busy={cv.busy}>
          {cv.busy ? t('cv.uploading') : cv.available ? t('cv.replace') : t('cv.upload')}
          <input type="file" className="ap-file" accept="application/pdf" aria-label={`${t('cv.upload')}, ${name}`} disabled={cv.busy} onChange={cv.onFile} />
        </label>
        {cv.available && (
          <button type="button" className="ap-btn danger" disabled={cv.busy} onClick={cv.remove}>{t('common.remove')}</button>
        )}
      </div>
    </div>
  )
}
