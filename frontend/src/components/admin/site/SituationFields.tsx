import { useTranslation } from 'react-i18next'
import type { Situation, SituationType } from '../../../api/types'
import { SITUATIONS, STANDARD_SITUATION } from '../../../site/situation'
import { TextInput } from '../../form/TextInput'
import { chosenSituations, emptyText, ownGap } from './siteForm'
import TextPair from './TextPair'

/** Etiketten ska få plats i kontaktkortets list. */
const MAX_CUSTOM = 60

interface SituationFieldsProps {
  value: Situation
  onChange: (value: Situation) => void
}

/** Vad jag gör just nu, till när, och vad som gäller sedan. */
export default function SituationFields({ value, onChange }: SituationFieldsProps) {
  const { t } = useTranslation('admin')
  const hasEnd = value.until !== null
  return (
    <>
      <div className="site-languages">
        <SituationSelect label={t('site.situation.type')} value={value.type} onChange={(type) => onChange({ ...value, type })} />
      </div>
      <label className="af-check">
        <input
          type="checkbox"
          checked={hasEnd}
          onChange={(e) => onChange({
            ...value,
            until: e.target.checked ? '' : null,
            then: e.target.checked ? value.then ?? STANDARD_SITUATION.type : null,
          })}
        />
        {t('site.situation.hasEnd')}
      </label>
      {hasEnd && (
        <>
          <div className="site-languages">
            <label className="af-field">
              <span className="af-label">{t('site.situation.until')}</span>
              <TextInput type="date" required value={value.until ?? ''} onChange={(e) => onChange({ ...value, until: e.target.value })} />
            </label>
            <SituationSelect
              label={t('site.situation.then')}
              value={value.then ?? STANDARD_SITUATION.type}
              onChange={(then) => onChange({ ...value, then })}
            />
          </div>
          <span className="af-hint">{t('site.situation.untilHint')}</span>
        </>
      )}
      {chosenSituations(value).includes('CUSTOM') && (
        <TextPair
          label={t('site.situation.custom')}
          value={value.custom ?? emptyText()}
          onChange={(custom) => onChange({ ...value, custom })}
          gap={ownGap(value.custom ?? emptyText())}
          maxLength={MAX_CUSTOM}
          required
        />
      )}
    </>
  )
}

function SituationSelect({ label, value, onChange }: { label: string; value: SituationType; onChange: (value: SituationType) => void }) {
  const { t } = useTranslation('admin')
  const { t: site } = useTranslation()
  return (
    <label className="af-field">
      <span className="af-label">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as SituationType)}>
        {SITUATIONS.map((name) => (
          <option key={name} value={name}>{name === 'CUSTOM' ? t('site.situation.custom') : site(`situation.${name}.label`)}</option>
        ))}
      </select>
    </label>
  )
}
