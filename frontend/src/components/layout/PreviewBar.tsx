import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router'
import { isPreview, previewHasDraft } from '../../site/site'
import { THEMES, tryTheme, useTriedTheme } from '../../site/theme'
import './PreviewBar.css'

const NEUTRAL = 'neutral'

/** Remsan som visar att man är i förhandsvisningen, och om det är ett utkast man ser. */
export default function PreviewBar() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const tried = useTriedTheme()
  if (!isPreview() || pathname.startsWith('/admin')) return null
  return (
    <aside className="preview-bar" aria-label={t('preview.title')}>
      <strong>{t('preview.title')}</strong>
      <span>{previewHasDraft() ? t('preview.text') : t('preview.noDraft')}</span>
      <label>
        {t('preview.theme')}
        {/* Provas bara här. Inget sparas, och laddar man om gäller inställningen igen. */}
        <select
          value={tried ? tried.name ?? NEUTRAL : ''}
          onChange={({ target: { value } }) =>
            tryTheme(value === '' ? null : value === NEUTRAL ? { mode: 'NEUTRAL', name: null } : { mode: 'FIXED', name: value })}
        >
          <option value="">{t('preview.themeSetting')}</option>
          <option value={NEUTRAL}>{t('themes.neutral')}</option>
          {THEMES.map((name) => <option key={name} value={name}>{t(`themes.${name}`)}</option>)}
        </select>
      </label>
      {/* Vanlig länk: sidan laddas om, och då är förhandsvisningen avslutad. */}
      <a href="/admin/site">{t('preview.back')}</a>
    </aside>
  )
}
