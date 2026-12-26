import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import type { Translated } from '../../../api/types'
import { TextArea, TextInput } from '../../form/TextInput'
import type { EnglishGap } from './siteForm'

const MAX_TEXT = 1000
const LANGUAGES = ['sv', 'en'] as const

interface TextPairProps {
  label: string
  value: Translated
  onChange: (value: Translated) => void
  gap: EnglishGap
  /** Texten som gäller när fältet är tomt. Utan den finns ingen Återställ-knapp. */
  standard?: Translated
  multiline?: boolean
  maxLength?: number
  /** Svenskan måste fyllas i. */
  required?: boolean
}

/** En text på svenska och engelska, sida vid sida. */
export default function TextPair({ label, value, onChange, gap, standard, multiline, maxLength = MAX_TEXT, required }: TextPairProps) {
  const { t } = useTranslation('admin')
  const id = useId()
  return (
    <div className="site-pair" role="group" aria-labelledby={`${id}-label`}>
      <span className="site-pair-label" id={`${id}-label`}>{label}</span>
      <div className="site-languages">
        {LANGUAGES.map((language) => {
          const field = {
            id: `${id}-${language}`,
            lang: language,
            maxLength,
            value: value[language],
            placeholder: standard?.[language],
            required: required && language === 'sv',
            'aria-describedby': gap && language === 'en' ? `${id}-gap` : undefined,
          }
          const set = (text: string) => onChange({ ...value, [language]: text })
          return (
            <div key={language} className="af-field">
              <span className="site-field-head">
                <label className="af-label" htmlFor={field.id}>{t(`site.${language}`)}</label>
                {standard && value[language].trim() !== standard[language] && (
                  <button
                    type="button"
                    className="site-link"
                    aria-label={t('site.resetLabel', { field: label, language: t(`site.${language}`).toLowerCase() })}
                    onClick={() => {
                      set(standard[language])
                      // Knappen försvinner, så fokus flyttas till fältet.
                      document.getElementById(field.id)?.focus()
                    }}
                  >
                    {t('site.reset')}
                  </button>
                )}
              </span>
              {multiline
                ? <TextArea {...field} rows={4} onChange={(e) => set(e.target.value)} />
                : <TextInput {...field} onChange={(e) => set(e.target.value)} />}
            </div>
          )
        })}
      </div>
      {gap && <span className="site-gap" id={`${id}-gap`}>{t(`site.${gap}`)}</span>}
    </div>
  )
}
