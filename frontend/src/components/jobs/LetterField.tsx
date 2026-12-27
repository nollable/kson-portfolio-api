import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import '../../i18n/admin'
import type { JobInput, LetterLanguage } from '../../api/jobs'
import { ask } from '../../hooks/ask'
import { TextArea } from '../form/TextInput'
import { fillLetter, missingIn } from './letters'
import { useLetters } from './useJobs'

/** Brevet till just den här ansökan. Hämtas från mallen, skrivs om och sparas med resten av formuläret. */
export default function LetterField({ job, onChange }: { job: JobInput; onChange: (letter: string | null) => void }) {
  const { t } = useTranslation('admin')
  const templates = useLetters().data
  const [copied, setCopied] = useState(false)
  const letter = job.letter ?? ''
  const missing = missingIn(letter)
  const available = (['sv', 'en'] as LetterLanguage[]).filter((l) => templates?.[l])

  async function use(language: LetterLanguage) {
    const question = { message: t('jobs.letters.replace'), yes: t('jobs.letters.replaceYes'), no: t('common.cancel'), danger: true }
    if (letter.trim() && !await ask(question)) return
    onChange(fillLetter(templates?.[language] ?? '', job))
    setCopied(false)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(letter)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <fieldset className="admin-card">
      <legend>{t('jobs.letters.title')}</legend>
      <div className="af-inline is-wide">
        {available.map((l) => (
          <button key={l} type="button" className="inbox-btn" onClick={() => void use(l)}>{t(l === 'sv' ? 'jobs.letters.useSv' : 'jobs.letters.useEn')}</button>
        ))}
        {templates && available.length === 0 && (
          <span className="muted">{t('jobs.letters.none')} <Link viewTransition to="/admin/jobs?tab=letters">{t('jobs.letters.write')}</Link></span>
        )}
        {letter && <button type="button" className="inbox-btn" onClick={() => void copy()}>{copied ? t('links.copied') : t('links.copy')}</button>}
      </div>
      <div className="is-wide">
        <TextArea
          rows={14}
          maxLength={20000}
          value={letter}
          aria-label={t('jobs.letters.title')}
          onChange={(e) => {
            onChange(e.target.value || null)
            setCopied(false)
          }}
        />
        {missing.length > 0 && <p className="job-warn job-letter-missing">{t('jobs.letters.missing', { fields: missing.join(', ') })}</p>}
      </div>
    </fieldset>
  )
}
