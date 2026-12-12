import { useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError, createProject, getAdminProject, listAdminProjects, suggestFromGitHub, toInput, updateProject, uploadImage } from '../api/admin'
import type { Project, ProjectInput, ProjectStatus, RepoSuggestion } from '../api/types'
import AdminNav from '../components/admin/AdminNav'
import AdminError from '../components/admin/AdminError'
import './AdminProjectsPage.css'

const GITHUB_REPO = /^https:\/\/(www\.)?github\.com\/[^/\s?#]+\/[^/\s?#]+/i
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Live' },
  { value: 'IN_PROGRESS', label: 'Pågår' },
  { value: 'ARCHIVED', label: 'Arkiverad (syns sist)' },
  { value: 'HIDDEN', label: 'Dold (syns inte publikt)' },
]

/** Formulärets värden. Allt som skrivs in är text, även tekniker och ordning. */
interface FormState {
  repoUrl: string
  title: string
  slug: string
  summary: string
  description: string
  techStack: string
  demoUrl: string
  imageUrl: string
  status: ProjectStatus
  featured: boolean
}

/** Fälten som knappen "Hämta från GitHub" kan fylla i. */
type SuggestedField = 'repoUrl' | 'title' | 'slug' | 'summary' | 'techStack' | 'demoUrl' | 'imageUrl'

const FIELD_LABELS: Record<SuggestedField, string> = {
  repoUrl: 'GitHub-länk',
  title: 'Titel',
  slug: 'Slug',
  summary: 'Sammanfattning',
  techStack: 'Tekniker',
  demoUrl: 'Demo-länk',
  imageUrl: 'Bild',
}

const EMPTY: FormState = {
  repoUrl: '',
  title: '',
  slug: '',
  summary: '',
  description: '',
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
  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{slug ? 'Redigera projekt' : 'Nytt projekt'}</h1>
        </div>
        <Link className="btn ghost" to="/admin/projects">← Alla projekt</Link>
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
  const { others, error, isPending } = useOtherProjects()
  if (error) return <AdminError error={error} what="hämta projekten" />
  if (isPending) return <p className="muted">Laddar...</p>
  // Ett nytt projekt hamnar sist.
  return <ProjectForm others={others} initialPosition={others.length} />
}

function EditExisting({ slug }: { slug: string }) {
  const { data, error, isPending } = useQuery({
    queryKey: ['admin-project', slug],
    queryFn: () => getAdminProject(slug),
    retry: false,
  })
  const list = useOtherProjects(slug)
  const failure = error ?? list.error
  if (failure) return <AdminError error={failure} what="hämta projektet" />
  if (isPending || list.isPending || !data) return <p className="muted">Hämtar projektet...</p>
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
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [form, setForm] = useState<FormState>(project ? fromProject(project) : EMPTY)
  const [position, setPosition] = useState(initialPosition)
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
    if (file.size > MAX_IMAGE_BYTES) setImageError('Bilden är större än 5 MB.')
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
      await queryClient.invalidateQueries()
      navigate('/admin/projects')
    },
    onError: (e: Error) => {
      if (e instanceof AdminApiError && e.status === 409) {
        setProblem(project
          ? { field: null, message: 'Projektet har ändrats någon annanstans sedan du öppnade det.', versionConflict: true }
          : { field: 'slug', message: 'Det finns redan ett projekt med den slugen.' })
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
        <Field label="GitHub-länk" error={errorFor('repoUrl')}>
          <div className="af-inline">
            <input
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
              {github.isPending ? 'Hämtar...' : 'Hämta från GitHub'}
            </button>
          </div>
        </Field>
        <p className="af-hint">
          Fyller i titel, slug, sammanfattning, tekniker, demo-länk och bild från repot. Du kan ändra allt innan du sparar.
        </p>
        {github.error && <p className="error">{githubMessage(github.error)}</p>}
        {pending && (
          <div className="af-overwrite" role="alert">
            <p>
              GitHub har andra värden för{' '}
              <strong>{pending.conflicts.map((k) => FIELD_LABELS[k].toLowerCase()).join(', ')}</strong>{' '}
              än det du redan har skrivit.
            </p>
            <div className="af-inline">
              <button type="button" className="ap-btn primary" onClick={() => apply(pending.values, false)}>Skriv över</button>
              <button type="button" className="ap-btn" onClick={() => apply(pending.values, true)}>Fyll bara tomma fält</button>
              <button type="button" className="ap-btn" onClick={() => setPending(null)}>Avbryt</button>
            </div>
          </div>
        )}
      </section>

      <div className="af-grid">
        <section className="admin-card af-fields">
          <Field label="Titel" error={errorFor('title')}>
            <input required maxLength={100} value={form.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <Field
            label="Slug"
            hint={project ? 'Adressen /projects/... kan inte ändras.' : 'Blir adressen /projects/...'}
            error={errorFor('slug')}
          >
            <input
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
          <Field label={`Sammanfattning (${form.summary.length}/300)`} hint="Står på projektkortet." error={errorFor('summary')}>
            <textarea required rows={3} maxLength={300} value={form.summary} onChange={(e) => set('summary', e.target.value)} />
          </Field>
          <Field label="Beskrivning" hint="Visas på projektsidan. Tom rad ger nytt stycke." error={errorFor('description')}>
            <textarea rows={8} maxLength={5000} value={form.description} onChange={(e) => set('description', e.target.value)} />
          </Field>
          <Field
            label="Tekniker"
            hint="Mellanslag delar upp, max 10. Heter något två ord? Använd komma: Spring Boot, Java"
            error={errorFor('techStack')}
          >
            <input value={form.techStack} placeholder="C# React Swagger" onChange={(e) => set('techStack', e.target.value)} />
            {splitTech(form.techStack).length > 0 && (
              <ul className="tags af-tags" aria-label="Så här sparas teknikerna">
                {splitTech(form.techStack).map((t) => <li key={t}>{t}</li>)}
              </ul>
            )}
          </Field>
          <Field label="Demo-länk" error={errorFor('demoUrl')}>
            <input type="url" value={form.demoUrl} placeholder="https://..." onChange={(e) => set('demoUrl', e.target.value)} />
          </Field>
        </section>

        <aside className="af-side">
          <section className="admin-card">
            <h2>Bild</h2>
            {form.imageUrl
              ? <img className="af-preview" src={form.imageUrl} alt="Förhandsvisning" />
              : <div className="af-preview empty">Ingen bild</div>}
            <input
              ref={fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              hidden
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <div className="af-inline">
              <button type="button" className="ap-btn" disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
                {upload.isPending ? 'Laddar upp...' : 'Ladda upp bild'}
              </button>
              {form.imageUrl && <button type="button" className="ap-btn" onClick={() => set('imageUrl', '')}>Ta bort bild</button>}
            </div>
            {imageError && <p className="error">{imageError}</p>}
            {errorFor('imageUrl') ?? errorFor('file')}
            <Field label="Eller en länk" hint="PNG, JPEG, WebP eller GIF, max 5 MB.">
              <input value={form.imageUrl} placeholder="https://... eller /api/images/..." onChange={(e) => set('imageUrl', e.target.value)} />
            </Field>
          </section>

          <section className="admin-card af-fields">
            <h2>Visning</h2>
            <Field label="Status" error={errorFor('status')}>
              <select value={form.status} onChange={(e) => set('status', e.target.value as ProjectStatus)}>
                {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </Field>
            <label className="af-check">
              <input type="checkbox" checked={form.featured} onChange={(e) => set('featured', e.target.checked)} />
              Utvald (visas först)
            </label>
            <div className="af-field">
              <span className="af-label">Placering</span>
              <OrderList others={others} title={form.title} position={position} onMove={setPosition} />
              <span className="af-hint">Utvalda visas ändå först och arkiverade sist.</span>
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
                Ladda om (dina ändringar försvinner)
              </button>
            </>
          )}
        </div>
      )}
      {problem?.field && <p className="error af-problem">Kolla fältet med rött.</p>}

      <div className="af-submit">
        <button type="submit" className="btn primary" disabled={save.isPending || upload.isPending}>
          {save.isPending ? 'Sparar...' : project ? 'Spara ändringar' : 'Publicera projekt'}
        </button>
        <Link className="btn ghost" to="/admin/projects">Avbryt</Link>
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
  const rows: { key: string; title: string; mine: boolean }[] = others.map((p) => ({ key: p.slug, title: p.title, mine: false }))
  rows.splice(position, 0, { key: '__mine', title: title.trim() || 'Det här projektet', mine: true })
  return (
    <ol className="af-order">
      {rows.map((r, i) => (
        <li key={r.key} className={r.mine ? 'mine' : undefined}>
          <span className="n">{i + 1}</span>
          <span className="t">{r.title}</span>
          {r.mine && (
            <span className="af-move">
              <button type="button" aria-label="Flytta upp" disabled={position === 0} onClick={() => onMove(position - 1)}>▲</button>
              <button type="button" aria-label="Flytta ner" disabled={position === rows.length - 1} onClick={() => onMove(position + 1)}>▼</button>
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
      return 'Hittade inte repot. Är det privat, eller är länken fel?'
    }
    if (error.status === 404) return 'Backend känner inte till /api/admin/github. Har Spring Boot startats om efter senaste ändringen?'
    if (error.status === 502) return 'GitHub svarar inte just nu. Försök igen om en stund, eller fyll i själv.'
    if (error.status === 401) return 'Inte inloggad. Ladda om sidan.'
  }
  return `Kunde inte hämta från GitHub: ${error.message}`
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
