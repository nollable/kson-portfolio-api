import { useTranslation } from 'react-i18next'
import { ta } from '../i18n/admin'
import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError, createProject, getAdminProject, listAdminProjects, suggestFromGitHub, toInput, updateProject, uploadImage } from '../api/admin'
import type { Project, ProjectInput, ProjectStatus, RepoSuggestion } from '../api/types'
import { forgetUnsavedChanges, isChanged, useUnsavedChanges } from '../hooks/useUnsavedChanges'
import AdminNav from '../components/admin/AdminNav'
import AdminError from '../components/admin/AdminError'
import './AdminProjectsPage.css'
import { TextArea, TextInput } from '../components/form/TextInput'

const GITHUB_REPO = /^https:\/\/(www\.)?github\.com\/[^/\s?#]+\/[^/\s?#]+/i
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const STATUSES = [
  { value: 'ACTIVE', key: 'edit.status.active' },
  { value: 'IN_PROGRESS', key: 'edit.status.inProgress' },
  { value: 'ARCHIVED', key: 'edit.status.archived' },
  { value: 'HIDDEN', key: 'edit.status.hidden' },
] as const

/** Formulärets värden. Allt som skrivs in är text, även tekniker och ordning. */
interface FormState {
  repoUrl: string
  title: string
  slug: string
  summary: string
  description: string
  summaryEn: string
  descriptionEn: string
  techStack: string
  demoUrl: string
  imageUrl: string
  status: ProjectStatus
  featured: boolean
}

/** Fälten som knappen "Hämta från GitHub" kan fylla i. */
type SuggestedField = 'repoUrl' | 'title' | 'slug' | 'summary' | 'techStack' | 'demoUrl' | 'imageUrl'

const EMPTY: FormState = {
  repoUrl: '',
  title: '',
  slug: '',
  summary: '',
  description: '',
  summaryEn: '',
  descriptionEn: '',
  techStack: '',
  demoUrl: '',
  imageUrl: '',
  status: 'IN_PROGRESS',
  featured: false,
}

function fromProject(p: Project): FormState {
  return {
    repoUrl: p.repoUrl ?? '',
    title: p.title,
    slug: p.slug,
    summary: p.summary,
    description: p.description ?? '',
    summaryEn: p.summaryEn ?? '',
    descriptionEn: p.descriptionEn ?? '',
    techStack: p.techStack.join(', '),
    demoUrl: p.demoUrl ?? '',
    imageUrl: p.imageUrl ?? '',
    status: p.status,
    featured: p.featured,
  }
}

/** "Min Cool App!" blir "min-cool-app". å, ä och ö blir a, a och o. */
function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
}

const blankToNull = (s: string) => (s.trim() === '' ? null : s.trim())

/**
 * "C# React swagger" blir tre tekniker. Finns det ett komma delas det bara vid komman,
 * så att namn med mellanslag går att skriva: "Spring Boot, Java".
 */
function splitTech(text: string): string[] {
  const parts = text.includes(',') ? text.split(',') : text.split(/\s+/)
  return [...new Set(parts.map((t) => t.trim()).filter((t) => t !== ''))]
}

/** /admin/projects/new skapar, /admin/projects/:slug ändrar. */
export default function AdminProjectEditPage() {
  const { slug } = useParams()
  const { t } = useTranslation('admin')
  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{slug ? t('edit.editTitle') : t('edit.newTitle')}</h1>
        </div>
        <Link viewTransition className="btn ghost" to="/admin/projects">{t('edit.all')}</Link>
      </div>
      {slug ? <EditExisting slug={slug} /> : <NewProject />}
    </div>
  )
}

/** Ordningen projekten har sinsemellan: sortOrder, sedan titel. */
const byOrder = (a: Project, b: Project) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title, 'sv')

/** De andra projekten i ordning, så att formuläret kan visa listan och flytta projektet i den. */
function useOtherProjects(exceptSlug?: string) {
  const query = useQuery({ queryKey: ['admin-projects'], queryFn: listAdminProjects, retry: false })
  return { ...query, others: (query.data ?? []).filter((p) => p.slug !== exceptSlug).sort(byOrder) }
}

function NewProject() {
  const { t } = useTranslation('admin')
  const { others, error, isPending } = useOtherProjects()
  if (error) return <AdminError error={error} what={t('errors.what.projects')} />
  if (isPending) return <p className="muted">{t('stats.fetching')}</p>
  // Ett nytt projekt hamnar sist.
  return <ProjectForm others={others} initialPosition={others.length} />
}

function EditExisting({ slug }: { slug: string }) {
  const { t } = useTranslation('admin')
  const { data, error, isPending } = useQuery({
    queryKey: ['admin-project', slug],
    queryFn: () => getAdminProject(slug),
    retry: false,
  })
  const list = useOtherProjects(slug)
  const failure = error ?? list.error
  if (failure) return <AdminError error={failure} what={t('errors.what.project')} />
  if (isPending || list.isPending || !data) return <p className="muted">{t('edit.loadingProject')}</p>
  const position = list.others.filter((p) => byOrder(p, data) < 0).length
  // Ny version (efter "Ladda om") ger ett nytt formulär med de senaste värdena.
  return <ProjectForm key={data.version} project={data} others={list.others} initialPosition={position} />
}

/**
 * Sparar ordningen 0, 1, 2... för de andra projekten, med en lucka där det här projektet står.
 * Bara projekt vars ordning faktiskt ändras skickas.
 */
async function renumberOthers(others: Project[], position: number) {
  const order = [...others]
  for (const [index, other] of order.entries()) {
    const wanted = index < position ? index : index + 1
    if (other.sortOrder !== wanted) await updateProject(other.slug, { ...toInput(other), sortOrder: wanted })
  }
}

interface Problem {
  field: string | null
  message: string
  versionConflict?: boolean
}

interface FormProps {
  project?: Project
  /** Alla andra projekt, för ordningslistan. */
  others: Project[]
  /** Platsen i listan, 0 är först. */
  initialPosition: number
}

function ProjectForm({ project, others, initialPosition }: FormProps) {
  const { t } = useTranslation('admin')
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState<FormState>(project ? fromProject(project) : EMPTY)
  const [position, setPosition] = useState(initialPosition)
  const [initial] = useState({ form, position })
  useUnsavedChanges(isChanged(initial, { form, position }))
  // Slugen följer titeln tills den ändras för hand. Ett befintligt projekt behåller alltid sin slug.
  const [slugTouched, setSlugTouched] = useState(Boolean(project))
  const [problem, setProblem] = useState<Problem | null>(null)
  const [imageError, setImageError] = useState<string | null>(null)
  const [pending, setPending] = useState<{ values: Partial<FormState>; conflicts: SuggestedField[] } | null>(null)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => {
      const next = { ...f, [key]: value }
      if (key === 'title' && !slugTouched) next.slug = slugify(String(value))
      return next
    })
  }

  // ---------- Hämta från GitHub ----------

  const apply = (values: Partial<FormState>, onlyEmpty: boolean) => {
    setForm((f) => {
      const next = { ...f }
      for (const [key, value] of Object.entries(values) as [SuggestedField, string][]) {
        if (!onlyEmpty || key === 'repoUrl' || f[key].trim() === '') next[key] = value
      }
      return next
    })
    if (values.slug && (!onlyEmpty || form.slug.trim() === '')) setSlugTouched(true)
    setPending(null)
  }

  const github = useMutation({
    mutationFn: () => suggestFromGitHub(form.repoUrl.trim()),
    onSuccess: (s: RepoSuggestion) => {
      const values: Partial<FormState> = { repoUrl: s.repoUrl, title: s.title, imageUrl: s.imageUrl }
      if (s.summary) values.summary = s.summary
      if (s.techStack.length > 0) values.techStack = s.techStack.join(', ')
      if (s.demoUrl) values.demoUrl = s.demoUrl
      if (s.slug && !project) values.slug = s.slug
      // Fält du redan har skrivit något annat i. Repo-länken räknas inte: den blir bara den rätta stavningen.
      const conflicts = (Object.keys(values) as SuggestedField[]).filter(
        (k) => k !== 'repoUrl' && form[k].trim() !== '' && form[k].trim() !== values[k],
      )
      // En automatisk slug från titeln är inte något du har skrivit själv.
      const realConflicts = conflicts.filter((k) => !(k === 'slug' && !slugTouched))
      if (realConflicts.length === 0) apply(values, false)
      else setPending({ values, conflicts: realConflicts })
    },
  })

  // ---------- Bild ----------

  const upload = useMutation({
    mutationFn: uploadImage,
    onSuccess: (url: string) => {
      set('imageUrl', url)
      setImageError(null)
    },
    onError: (e: Error) => setImageError(e.message),
  })

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_IMAGE_BYTES) setImageError(t('edit.imageTooBig'))
    else upload.mutate(file)
    if (fileInput.current) fileInput.current.value = ''
  }

  // ---------- Spara ----------

  const save = useMutation({
    mutationFn: async (input: ProjectInput) => {
      const saved = project ? await updateProject(project.slug, input) : await createProject(input)
      await renumberOthers(others, position)
      return saved
    },
    onSuccess: async () => {
      forgetUnsavedChanges()
      await queryClient.invalidateQueries()
      navigate('/admin/projects', { viewTransition: true })
    },
    onError: (e: Error) => {
      if (e instanceof AdminApiError && e.status === 409) {
        setProblem(project
          ? { field: null, message: t('edit.changedElsewhere'), versionConflict: true }
          : { field: 'slug', message: t('edit.slugTaken') })
      } else if (e instanceof AdminApiError) {
        setProblem({ field: e.field, message: e.message })
      } else {
        setProblem({ field: null, message: e.message })
      }
    },
  })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    setProblem(null)
    save.mutate({
      slug: form.slug.trim(),
      title: form.title.trim(),
      summary: form.summary.trim(),
      description: form.description,
      summaryEn: form.summaryEn.trim(),
      descriptionEn: form.descriptionEn,
      techStack: splitTech(form.techStack),
      repoUrl: blankToNull(form.repoUrl),
      demoUrl: blankToNull(form.demoUrl),
      status: form.status,
      featured: form.featured,
      sortOrder: position,
      version: project?.version,
      imageUrl: blankToNull(form.imageUrl),
    })
  }

  const errorFor = (field: string) =>
    problem?.field === field ? <span className="af-error">{problem.message}</span> : null

  const repoLooksRight = GITHUB_REPO.test(form.repoUrl.trim())

  return (
    <form className="af" onSubmit={onSubmit}>
      <section className="admin-card af-github">
        <Field label={t('edit.field.repoUrl')} error={errorFor('repoUrl')}>
          <div className="af-inline">
            <TextInput
              type="url"
              value={form.repoUrl}
              placeholder="https://github.com/nollable/mitt-projekt"
              onChange={(e) => set('repoUrl', e.target.value)}
            />
            <button
              type="button"
              className="ap-btn primary"
              disabled={!repoLooksRight || github.isPending}
              onClick={() => github.mutate()}
            >
              {github.isPending ? t('edit.fetching') : t('edit.fetch')}
            </button>
          </div>
        </Field>
        <p className="af-hint">
          {t('edit.fetchHint')}
        </p>
        {github.error && <p className="error">{githubMessage(github.error)}</p>}
        {pending && (
          <div className="af-overwrite" role="alert">
            <p>{t('edit.conflicts', { fields: pending.conflicts.map((k) => t(`edit.field.${k}`).toLowerCase()).join(', ') })}</p>
            <div className="af-inline">
              <button type="button" className="ap-btn primary" onClick={() => apply(pending.values, false)}>{t('edit.overwrite')}</button>
              <button type="button" className="ap-btn" onClick={() => apply(pending.values, true)}>{t('edit.fillEmpty')}</button>
              <button type="button" className="ap-btn" onClick={() => setPending(null)}>{t('common.cancel')}</button>
            </div>
          </div>
        )}
      </section>

      <div className="af-grid">
        <section className="admin-card af-fields">
          <Field label={t('edit.field.title')} error={errorFor('title')}>
            <TextInput required maxLength={100} value={form.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field
            label={t('edit.field.slug')}
            hint={project ? t('edit.slugFixed') : t('edit.slugNew')}
            error={errorFor('slug')}
          >
            <TextInput
              required
              maxLength={60}
              value={form.slug}
              readOnly={Boolean(project)}
              onChange={(e) => {
                setSlugTouched(true)
                set('slug', e.target.value)
              }}
            />
          </Field>
          <Field label={t('edit.summaryCount', { count: form.summary.length })} hint={t('edit.summaryHint')} error={errorFor('summary')}>
            <TextArea required rows={3} maxLength={300} value={form.summary} onChange={(e) => set('summary', e.target.value)} />
          </Field>
          <Field label={t('edit.description')} hint={t('edit.descriptionHint')} error={errorFor('description')}>
            <TextArea rows={8} maxLength={5000} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field
            label={t('edit.summaryEnCount', { count: form.summaryEn.length })}
            hint={t('edit.enHint')}
            error={errorFor('summaryEn')}
          >
            <TextArea lang="en" rows={3} maxLength={300} value={form.summaryEn} onChange={(e) => set('summaryEn', e.target.value)} />
          </Field>
          <Field label={t('edit.descriptionEn')} hint={t('edit.enHint')} error={errorFor('descriptionEn')}>
            <TextArea lang="en" rows={8} maxLength={5000} value={form.descriptionEn} onChange={(e) => set('descriptionEn', e.target.value)} />
          </Field>
          <Field
            label={t('edit.field.techStack')}
            hint={t('edit.techHint')}
            error={errorFor('techStack')}
          >
            <TextInput value={form.techStack} placeholder="C# React Swagger" onChange={(e) => set('techStack', e.target.value)} />
            {splitTech(form.techStack).length > 0 && (
              <ul className="tags af-tags" aria-label={t('edit.techPreview')}>
                {splitTech(form.techStack).map((tech) => <li key={tech}>{tech}</li>)}
              </ul>
            )}
          </Field>
          <Field label={t('edit.field.demoUrl')} error={errorFor('demoUrl')}>
            <TextInput type="url" value={form.demoUrl} placeholder="https://..." onChange={(e) => set('demoUrl', e.target.value)} />
          </Field>
        </section>

        <aside className="af-side">
          <section className="admin-card">
            <h2>{t('edit.field.imageUrl')}</h2>
            {form.imageUrl
              ? <img className="af-preview" src={form.imageUrl} alt={t('edit.preview')} />
              : <div className="af-preview empty">{t('edit.noImage')}</div>}
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <div className="af-inline">
              <button type="button" className="ap-btn" disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
                {upload.isPending ? t('cv.uploading') : t('edit.uploadImage')}
              </button>
              {form.imageUrl && <button type="button" className="ap-btn" onClick={() => set('imageUrl', '')}>{t('edit.removeImage')}</button>}
            </div>
            {imageError && <p className="error">{imageError}</p>}
            {errorFor('imageUrl') ?? errorFor('file')}
            <Field label={t('edit.orLink')} hint={t('edit.imageHint')}>
              <TextInput value={form.imageUrl} placeholder={t('edit.imagePlaceholder')} onChange={(e) => set('imageUrl', e.target.value)} />
            </Field>
          </section>

          <section className="admin-card af-fields">
            <h2>{t('edit.display')}</h2>
            <Field label="Status" error={errorFor('status')}>
              <select value={form.status} onChange={(e) => set('status', e.target.value as ProjectStatus)}>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{t(s.key)}</option>)}
              </select>
            </Field>
            <label className="af-check">
              <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
              {t('edit.featured')}
            </label>
            <div className="af-field">
              <span className="af-label">{t('edit.position')}</span>
              <OrderList others={others} title={form.title} position={position} onMove={setPosition} />
              <span className="af-hint">{t('edit.positionHint')}</span>
              {errorFor('sortOrder')}
            </div>
          </section>
        </aside>
      </div>

      {problem && !problem.field && (
        <div className="error af-problem">
          {problem.message}
          {problem.versionConflict && project && (
            <>
              {' '}
              <button
                type="button"
                className="ap-btn"
                onClick={() => queryClient.invalidateQueries({ queryKey: ['admin-project', project.slug] })}
              >
                {t('edit.reload')}
              </button>
            </>
          )}
        </div>
      )}
      {problem?.field && <p className="error af-problem">{t('edit.checkRed')}</p>}

      <div className="af-submit">
        <button type="submit" className="btn primary" disabled={save.isPending || upload.isPending}>
          {save.isPending ? t('edit.saving') : project ? t('edit.saveChanges') : t('edit.publish')}
        </button>
        <Link viewTransition className="btn ghost" to="/admin/projects">{t('common.cancel')}</Link>
      </div>
    </form>
  )
}

/** Listan över projekten med det här insorterat. Pilarna flyttar det ett steg i taget. */
function OrderList({ others, title, position, onMove }: {
  others: Project[]
  title: string
  position: number
  onMove: (position: number) => void
}) {
  const { t } = useTranslation('admin')
  const rows: { key: string; title: string; mine: boolean }[] = others.map((p) => ({ key: p.slug, title: p.title, mine: false }))
  rows.splice(position, 0, { key: '__mine', title: title.trim() || t('edit.thisProject'), mine: true })
  return (
    <ol className="af-order">
      {rows.map((r, i) => (
        <li key={r.key} className={r.mine ? 'mine' : undefined}>
          <span className="n">{i + 1}</span>
          <span className="t">{r.title}</span>
          {r.mine && (
            <span className="af-move">
              <button type="button" aria-label={t('edit.moveUp')} disabled={position === 0} onClick={() => onMove(position - 1)}>▲</button>
              <button type="button" aria-label={t('edit.moveDown')} disabled={position === rows.length - 1} onClick={() => onMove(position + 1)}>▼</button>
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

function githubMessage(error: Error): string {
  if (error instanceof AdminApiError) {
    // Backendens eget 404 för repot. Ett annat 404 betyder att endpointen saknas, t.ex. en gammal backend som inte startats om.
    if (error.status === 404 && error.message.startsWith('GitHub repository')) {
      return ta('edit.github.notFound')
    }
    if (error.status === 404) return ta('edit.github.noEndpoint')
    if (error.status === 502) return ta('edit.github.down')
    if (error.status === 401) return ta('edit.github.signIn')
  }
  return ta('edit.github.failed', { message: error.message })
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: ReactNode; children: ReactNode }) {
  return (
    <label className={error ? 'af-field has-error' : 'af-field'}>
      <span className="af-label">{label}</span>
      {children}
      {hint && <span className="af-hint">{hint}</span>}
      {error}
    </label>
  )
}
