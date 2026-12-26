import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { isPreview } from '../../site/site'
import './PreviewBar.css'

/** Remsan som visar att man ser utkastet och inte den riktiga sidan. */
export default function PreviewBar() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  if (!isPreview() || pathname.startsWith('/admin')) return null
  return (
    <aside className="preview-bar" aria-label={t('preview.title')}>
      <strong>{t('preview.title')}</strong>
      <span>{t('preview.text')}</span>
      {/* Vanlig länk: sidan laddas om, och då är förhandsvisningen avslutad. */}
      <a href="/admin/site">{t('preview.back')}</a>
    </aside>
  )
}
