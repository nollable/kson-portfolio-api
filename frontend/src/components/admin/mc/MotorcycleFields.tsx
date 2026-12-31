import { type FormEvent, type ReactNode, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../../../api/admin'
import { createMotorcycle, updateMotorcycle } from '../../../api/adminMotorcycles'
import type { AdminMotorcycle, FallbackShape, MotorcycleStatus } from '../../../api/types'
import { isChanged, useUnsavedChanges } from '../../../hooks/useUnsavedChanges'
import '../../../i18n/mc'
import { TextArea, TextInput } from '../../form/TextInput'
import EnglishFold from './EnglishFold'
import EngineSoundField from './EngineSoundField'
import { EMPTY_FORM, type MotorcycleForm, SHAPES, slugify, STATUSES, toForm, toInput, withLift, withStatus } from './motorcycleForm'
import SpecEditor from './SpecEditor'

interface Problem {
  field: string | null
  message: string
  versionConflict?: boolean
}

interface MotorcycleFieldsProps {
  /** Saknas för en ny hoj. */
  bike?: AdminMotorcycle
  /** Hämtar hojen igen och börjar om med ett nytt formulär. */
  onReload?: () => void
}

/** Formuläret för en hoj. Ordningen ändras i listan. */
export default function MotorcycleFields({ bike, onReload }: MotorcycleFieldsProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // Versionen hör ihop med värdena i fälten, även om hojen hämtas igen under tiden.
  const [initial, setInitial] = useState(() => ({ form: bike ? toForm(bike) : EMPTY_FORM, version: bike?.version }))
  const [form, setForm] = useState(initial.form)
  const changed = isChanged(initial.form, form)
  useUnsavedChanges(changed)
  const [saved, setSaved] = useState(false)
  // Slugen följer namnet tills den ändras för hand. En sparad hoj behåller alltid sin slug.
  const [slugTouched, setSlugTouched] = useState(Boolean(bike))
  const [problem, setProblem] = useState<Problem | null>(null)

  const set = <K extends keyof MotorcycleForm>(key: K, value: MotorcycleForm[K]) => setForm((f) => ({ ...f, [key]: value }))

  const save = useMutation({
    mutationFn: (sent: MotorcycleForm) => {
      const input = toInput(sent, initial.version)
      return bike ? updateMotorcycle(bike.slug, input) : createMotorcycle(input)
    },
    onSuccess: async (saved, sent) => {
      // Bara det här formuläret är sparat. Ett påbörjat logginlägg på samma sida ska fortfarande ge en fråga,
      // och stannar man för att skriva klart det gäller den nya versionen. flushSync: före navigate här under.
      flushSync(() => setInitial({ form: sent, version: saved.version }))
      await queryClient.invalidateQueries()
      // Man stannar kvar, för det är vanligt att fortsätta med bilder eller logg.
      if (bike) setSaved(true)
      else navigate(`/admin/mc/${saved.slug}`, { replace: true, state: { created: true }, viewTransition: true })
    },
    onError: (e: Error) => {
      if (e instanceof AdminApiError && e.status === 409) {
        setProblem(bike
          ? { field: null, message: t('edit.changedElsewhere'), versionConflict: true }
          : { field: 'slug', message: t('edit.slugTaken') })
      } else {
        setProblem({ field: e instanceof AdminApiError ? e.field : null, message: e.message })
      }
    },
  })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    setProblem(null)
    setSaved(false)
    save.mutate(form)
  }

  const errorFor = (field: keyof MotorcycleForm) =>
    problem?.field === field ? <span className="af-error">{problem.message}</span> : null

  const year = (field: 'modelYear' | 'acquiredYear' | 'soldYear') => (
    <Field label={t(`edit.${field}`)} error={errorFor(field)}>
      <TextInput type="number" inputMode="numeric" min={1900} max={2100} value={form[field]}
        onChange={(e) => set(field, e.target.value)} />
    </Field>
  )

  return (
    <form className="af" onSubmit={onSubmit}>
      <div className="af-grid">
        <div className="af">
          <section className="admin-card af-fields">
            <Field label={t('edit.name')} hint={t('edit.nameHint')} error={errorFor('name')}>
              <TextInput required maxLength={100} value={form.name} onChange={(e) => {
                const name = e.target.value
                setForm((f) => ({ ...f, name, slug: slugTouched ? f.slug : slugify(name) }))
              }} />
            </Field>
            <Field label={t('admin:edit.field.slug')} hint={t(bike ? 'edit.slugFixed' : 'edit.slugNew')} error={errorFor('slug')}>
              <TextInput required maxLength={60} value={form.slug} readOnly={Boolean(bike)} onChange={(e) => {
                setSlugTouched(true)
                set('slug', e.target.value)
              }} />
            </Field>
            <Field label={t('admin:edit.summaryCount', { count: form.summary.length })} hint={t('edit.summaryHint')} error={errorFor('summary')}>
              <TextArea required rows={3} maxLength={300} value={form.summary} onChange={(e) => set('summary', e.target.value)} />
            </Field>
            <Field label={t('admin:edit.description')} hint={t('edit.descriptionHint')} error={errorFor('description')}>
              <TextArea rows={8} maxLength={5000} value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>
            <EnglishFold filled={form.summaryEn !== '' || form.descriptionEn !== ''}
              hasError={problem?.field === 'summaryEn' || problem?.field === 'descriptionEn'}>
              <Field label={t('admin:edit.summaryEnCount', { count: form.summaryEn.length })} hint={t('admin:edit.enHint')} error={errorFor('summaryEn')}>
                <TextArea lang="en" rows={3} maxLength={300} value={form.summaryEn} onChange={(e) => set('summaryEn', e.target.value)} />
              </Field>
              <Field label={t('admin:edit.descriptionEn')} hint={t('admin:edit.enHint')} error={errorFor('descriptionEn')}>
                <TextArea lang="en" rows={8} maxLength={5000} value={form.descriptionEn} onChange={(e) => set('descriptionEn', e.target.value)} />
              </Field>
            </EnglishFold>
          </section>
          <SpecEditor rows={form.specs} onChange={(specs) => set('specs', specs)} error={errorFor('specs')} />
        </div>

        <aside className="af-side">
          <section className="admin-card af-fields">
            <h2>{t('edit.statusTitle')}</h2>
            <Field label={t('edit.status')} error={errorFor('status')}>
              <select value={form.status} onChange={(e) => {
                const status = e.target.value as MotorcycleStatus
                setForm((f) => withStatus(f, status))
              }}>
                {STATUSES.map((status) => <option key={status} value={status}>{t(`mc:status.${status}`)}</option>)}
              </select>
            </Field>
            <div className="mc-years">
              {year('modelYear')}
              {year('acquiredYear')}
              {form.status === 'SOLD' && year('soldYear')}
            </div>
            <span className="af-hint">{t('edit.yearsHint')}</span>
          </section>

          <section className="admin-card af-fields">
            <h2>{t('admin:edit.display')}</h2>
            <Check label={t('edit.hidden')} checked={form.hidden} onChange={(hidden) => set('hidden', hidden)} />
            {/* En såld hoj har ingen plats på golvet. */}
            {form.status !== 'SOLD' && (
              <Check label={t('edit.onLift')} checked={form.garageSpot === 'LIFT'}
                onChange={(onLift) => setForm((f) => withLift(f, onLift, initial.form.garageSpot))} />
            )}
            {errorFor('garageSpot')}
            <EngineSoundField value={form} onChange={(sound) => setForm((f) => ({ ...f, ...sound }))} />
            {errorFor('engineSound')}
            {errorFor('engineRecordingId')}
            <Check label={t('edit.fuseBox')} checked={form.fuseBox} onChange={(fuseBox) => set('fuseBox', fuseBox)} />
            <Field label={t('edit.fallbackShape')} hint={t('edit.fallbackHint')} error={errorFor('fallbackShape')}>
              <select value={form.fallbackShape} onChange={(e) => set('fallbackShape', e.target.value as FallbackShape)}>
                {SHAPES.map((shape) => <option key={shape} value={shape}>{t(`edit.shape.${shape}`)}</option>)}
              </select>
            </Field>
          </section>
        </aside>
      </div>

      {problem && (
        <div className="error af-problem" role="alert">
          {problem.field ? t('admin:edit.checkRed') : problem.message}
          {problem.versionConflict && (
            <>
              {' '}
              <button type="button" className="ap-btn" onClick={onReload}>{t('admin:edit.reload')}</button>
            </>
          )}
        </div>
      )}

      <div className="af-submit mc-save">
        <button type="submit" className="btn primary" disabled={save.isPending}>
          {t(save.isPending ? 'admin:edit.saving' : bike ? 'admin:edit.saveChanges' : 'edit.create')}
        </button>
        <Link viewTransition className="btn ghost" to="/admin/mc">{t(bike ? 'edit.back' : 'admin:common.cancel')}</Link>
        <span role="status" className={changed ? 'mc-unsaved' : undefined}>
          {bike && changed ? t('edit.unsaved') : saved && t('edit.saved')}
        </span>
      </div>
    </form>
  )
}

interface FieldProps {
  label: string
  hint?: string
  error: ReactNode
  children: ReactNode
}

function Field({ label, hint, error, children }: FieldProps) {
  return (
    <label className={error ? 'af-field has-error' : 'af-field'}>
      <span className="af-label">{label}</span>
      {children}
      {hint && <span className="af-hint">{hint}</span>}
      {error}
    </label>
  )
}

interface CheckProps {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

function Check({ label, checked, onChange }: CheckProps) {
  return (
    <label className="af-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}
