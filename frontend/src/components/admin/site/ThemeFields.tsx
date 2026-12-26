import { useTranslation } from 'react-i18next'
import type { Theme } from '../../../api/types'
import { useNow } from '../../../hooks/useNow'
import { dayInSweden } from '../../../site/situation'
import { themeOn, THEMES } from '../../../site/theme'

const MODES = ['AUTO', 'FIXED', 'NEUTRAL'] as const

interface ThemeFieldsProps {
  value: Theme
  onChange: (value: Theme) => void
}

/** Sidans färger: efter datum, ett fast tema eller de vanliga. */
export default function ThemeFields({ value, onChange }: ThemeFieldsProps) {
  const { t } = useTranslation('admin')
  const { t: site } = useTranslation()
  const today = themeOn(dayInSweden(useNow(60_000)))
  return (
    <>
      <div className="site-languages">
        <label className="af-field">
          <span className="af-label">{t('site.theme.mode')}</span>
          <select
            value={value.mode}
            onChange={(e) => {
              const mode = e.target.value as Theme['mode']
              onChange({ mode, name: mode === 'FIXED' ? today : null })
            }}
          >
            {MODES.map((mode) => <option key={mode} value={mode}>{t(`site.theme.modes.${mode}`)}</option>)}
          </select>
        </label>
        {value.mode === 'FIXED' && (
          <label className="af-field">
            <span className="af-label">{t('site.theme.name')}</span>
            <select value={value.name ?? ''} onChange={(e) => onChange({ mode: 'FIXED', name: e.target.value })}>
              {THEMES.map((name) => <option key={name} value={name}>{site(`themes.${name}`)}</option>)}
            </select>
          </label>
        )}
      </div>
      {value.mode === 'AUTO' && (
        <>
          <span className="af-hint">{t('site.theme.today', { theme: site(`themes.${today}`) })}</span>
          <ul className="site-periods">
            {THEMES.map((name) => <li key={name}><strong>{site(`themes.${name}`)}</strong> {t(`site.theme.periods.${name}`)}</li>)}
          </ul>
        </>
      )}
      <span className="af-hint">{t('site.theme.hint')}</span>
    </>
  )
}
