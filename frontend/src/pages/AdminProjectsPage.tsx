import { useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteProject, listAdminProjects, toInput, updateProject } from '../api/admin'
import type { Project, ProjectStatus } from '../api/types'
import { statusBadge } from '../components/projects/projectText'
import AdminNav from '../components/admin/AdminNav'
import AdminError from '../components/admin/AdminError'
import { useProjectClicks } from '../components/admin/useProjectClicks'
import CvCard from '../components/admin/CvCard'
import './AdminProjectsPage.css'

/** Alla projekt, dolda inräknade. Härifrån skapas, ändras, döljs, arkiveras och tas projekt bort. */
export default function AdminProjectsPage() {
  const queryClient = useQueryClient()
  const { data, error, isPending } = useQuery({
    queryKey: ['admin-projects'],
    queryFn: listAdminProjects,
    retry: false,
  })
  const [actionError, setActionError] = useState<string | null>(null)
  const clicks = useProjectClicks()

  // Publika listan och projektsidorna ska också visa ändringen direkt.
  const refresh = () => queryClient.invalidateQueries()

  const setStatus = useMutation({
    mutationFn: ({ project, status }: { project: Project; status: ProjectStatus }) =>
      updateProject(project.slug, { ...toInput(project), status }),
    onSuccess: () => setActionError(null),
    onError: (e: Error) => setActionError(`Kunde inte byta status: ${e.message}`),
    onSettled: refresh,
  })

  const remove = useMutation({
    mutationFn: (slug: string) => deleteProject(slug),
    onSuccess: () => setActionError(null),
    onError: (e: Error) => setActionError(`Kunde inte ta bort: ${e.message}`),
    onSettled: refresh,
  })

  const busy = setStatus.isPending || remove.isPending

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>Projekt</h1>
        </div>
        <Link className="btn primary" to="/admin/projects/new">+ Nytt projekt</Link>
      </div>

      <CvCard />

      {error && <AdminError error={error} what="hämta projekten" />}
      {isPending && !error && <p className="muted">Hämtar projekt...</p>}
      {actionError && <p className="error">{actionError}</p>}

      {data && data.length === 0 && <p className="muted">Inga projekt än. Skapa det första!</p>}
      {data && data.length > 0 && (
        <ul className="ap-list">
          {data.map((p) => (
            <ProjectRow
              key={p.slug}
              project={p}
              clicks={clicks(p.slug)}
              busy={busy}
              onStatus={(status) => setStatus.mutate({ project: p, status })}
              onDelete={() => remove.mutate(p.slug)}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

interface RowProps {
  project: Project
  clicks: string | null
  busy: boolean
  onStatus: (status: ProjectStatus) => void
  onDelete: () => void
}

function ProjectRow({ project, clicks, busy, onStatus, onDelete }: RowProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const badge = statusBadge(project.status)
  const hidden = project.status === 'HIDDEN'
  const archived = project.status === 'ARCHIVED'

  return (
    <li className={hidden ? 'ap-row is-hidden' : 'ap-row'}>
      {project.imageUrl
        ? <img className="ap-thumb" src={project.imageUrl} alt="" loading="lazy" />
        : <div className="ap-thumb empty" aria-hidden="true" />}
      <div className="ap-info">
        <div className="ap-title">
          <Link to={`/admin/projects/${project.slug}`}>{project.title}</Link>
          <span className={badge.className}>{badge.text}</span>
          {project.featured && <span className="ap-featured" title="Utvald">★</span>}
        </div>
        <div className="ap-meta">
          /{project.slug} · ordning {project.sortOrder} · ändrad {new Date(project.updatedAt).toLocaleDateString('sv-SE')}
          {clicks && <> · <span className="ap-clicks" title="Klick på demo och GitHub, senaste 30 dagarna">{clicks}</span></>}
        </div>
      </div>
      <div className="ap-actions">
        {confirmDelete ? (
          <>
            <span className="ap-confirm">Ta bort för gott?</span>
            <button type="button" className="ap-btn danger" disabled={busy} onClick={onDelete}>Ja, ta bort</button>
            <button type="button" className="ap-btn" onClick={() => setConfirmDelete(false)}>Avbryt</button>
          </>
        ) : (
          <>
            <Link className="ap-btn" to={`/admin/projects/${project.slug}`}>Redigera</Link>
            <button type="button" className="ap-btn" disabled={busy} onClick={() => onStatus(hidden ? 'ACTIVE' : 'HIDDEN')}>
              {hidden ? 'Visa' : 'Dölj'}
            </button>
            <button type="button" className="ap-btn" disabled={busy} onClick={() => onStatus(archived ? 'ACTIVE' : 'ARCHIVED')}>
              {archived ? 'Återställ' : 'Arkivera'}
            </button>
            <button type="button" className="ap-btn danger" disabled={busy} onClick={() => setConfirmDelete(true)}>Ta bort</button>
          </>
        )}
      </div>
    </li>
  )
}
