import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import '../i18n/admin'
import { type CSSProperties, useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteProject, listAdminProjects, toInput, updateProject } from '../api/admin'
import type { Project, ProjectStatus } from '../api/types'
import { statusBadge } from '../components/projects/projectText'
import AdminNav from '../components/admin/AdminNav'
import AdminError from '../components/admin/AdminError'
import { useProjectClicks } from '../components/admin/useProjectClicks'
import CvCard from '../components/admin/CvCard'
import RowMenu from '../components/admin/RowMenu'
import { GROUPS, type GroupName, groupOf, reorder } from '../components/admin/projectOrder'
import { useDragSort } from '../components/admin/useDragSort'
import './AdminProjectsPage.css'

const KEY = ['admin-projects']

const handleId = (slug: string) => `ap-handle-${slug}`

/** Alla projekt, dolda inräknade. Härifrån skapas, ändras, döljs, arkiveras och tas projekt bort. */
export default function AdminProjectsPage() {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const { data, error, isPending } = useQuery({
    queryKey: KEY,
    queryFn: listAdminProjects,
    retry: false,
  })
  const [actionError, setActionError] = useState<string | null>(null)
  const [moved, setMoved] = useState('')
  const clicks = useProjectClicks()

  // Publika listan och projektsidorna ska också visa ändringen direkt.
  const refresh = () => queryClient.invalidateQueries()

  const setStatus = useMutation({
    mutationFn: ({ project, status }: { project: Project; status: ProjectStatus }) =>
      updateProject(project.slug, { ...toInput(project), status }),
    onSuccess: () => setActionError(null),
    onError: (e: Error) => setActionError(t('projects.statusFailed', { message: e.message })),
    onSettled: refresh,
  })

  const remove = useMutation({
    mutationFn: (slug: string) => deleteProject(slug),
    onSuccess: () => setActionError(null),
    onError: (e: Error) => setActionError(t('projects.deleteFailed', { message: e.message })),
    onSettled: refresh,
  })

  // Listan visar den nya ordningen direkt. Går något fel hämtas den riktiga ordningen igen.
  const saveOrder = useMutation({
    mutationFn: async ({ before, after }: { before: Project[]; after: Project[] }) => {
      const old = new Map(before.map((p) => [p.slug, p.sortOrder]))
      for (const p of after) {
        if (old.get(p.slug) !== p.sortOrder) await updateProject(p.slug, toInput(p))
      }
    },
    onMutate: async ({ after }) => {
      setActionError(null)
      // En hämtning som redan är på väg får inte skriva över den nya ordningen.
      await queryClient.cancelQueries({ queryKey: KEY })
      queryClient.setQueryData(KEY, after)
    },
    onError: (e: Error) => setActionError(t('projects.orderFailed', { message: e.message })),
    onSettled: refresh,
  })

  const busy = setStatus.isPending || remove.isPending || saveOrder.isPending

  const move = (group: GroupName, from: number, to: number) => {
    if (!data || busy) return
    const project = data.filter((p) => groupOf(p) === group)[from]
    saveOrder.mutate({ before: data, after: reorder(data, group, from, to) })
    setMoved(t('projects.moved', { title: project.title, position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Utan det här går det bara att trycka piltangenten en gång.
    window.setTimeout(() => document.getElementById(handleId(project.slug))?.focus({ preventScroll: true }), 50)
  }

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('projects.title')}</h1>
        </div>
        <Link viewTransition className="btn primary" to="/admin/projects/new">{t('projects.new')}</Link>
      </div>

      <CvCard />

      {error && <AdminError error={error} what={t('errors.what.projects')} />}
      {isPending && !error && <p className="muted">{t('projects.loading')}</p>}
      {actionError && <p className="error">{actionError}</p>}

      {data && data.length === 0 && <p className="muted">{t('projects.empty')}</p>}
      {data && data.length > 0 && (
        <>
          <p className="ap-order-note muted" role="status">
            {saveOrder.isPending ? t('projects.savingOrder') : t('projects.orderHint')}
          </p>
          <span className="sr-only" aria-live="polite">{moved}</span>
          {GROUPS.map((group) => (
            <ProjectGroup
              key={group}
              group={group}
              projects={data.filter((p) => groupOf(p) === group)}
              clicks={clicks}
              busy={busy}
              onMove={(from, to) => move(group, from, to)}
              onStatus={(project, status) => setStatus.mutate({ project, status })}
              onDelete={(slug) => remove.mutate(slug)}
            />
          ))}
        </>
      )}
    </div>
  )
}

interface GroupProps {
  group: GroupName
  projects: Project[]
  clicks: (slug: string) => string | null
  busy: boolean
  onMove: (from: number, to: number) => void
  onStatus: (project: Project, status: ProjectStatus) => void
  onDelete: (slug: string) => void
}

/** Utvalda, övriga eller arkiverade. Sidan visar alltid grupperna i den ordningen, så man drar bara inom en grupp. */
function ProjectGroup({ group, projects, clicks, busy, onMove, onStatus, onDelete }: GroupProps) {
  const { t } = useTranslation('admin')
  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort(onMove, busy)
  if (projects.length === 0) return null
  return (
    <section className="ap-group">
      <h2>{t(`projects.group.${group}`)}</h2>
      <ul className={draggedIndex === null ? 'ap-list' : 'ap-list is-sorting'} ref={listRef}>
        {projects.map((p, i) => (
          <ProjectRow
            key={p.slug}
            project={p}
            clicks={clicks(p.slug)}
            busy={busy}
            dragged={i === draggedIndex}
            style={rowStyle(i)}
            handle={projects.length > 1 ? handleProps(i) : null}
            onStatus={(status) => onStatus(p, status)}
            onDelete={() => onDelete(p.slug)}
          />
        ))}
      </ul>
    </section>
  )
}

interface RowProps {
  project: Project
  clicks: string | null
  busy: boolean
  dragged: boolean
  style: CSSProperties | undefined
  /** null när projektet är ensamt i sin grupp och inte går att flytta. */
  handle: ReturnType<ReturnType<typeof useDragSort>['handleProps']> | null
  onStatus: (status: ProjectStatus) => void
  onDelete: () => void
}

function ProjectRow({ project, clicks, busy, dragged, style, handle, onStatus, onDelete }: RowProps) {
  const { t } = useTranslation('admin')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const badge = statusBadge(project.status)
  const hidden = project.status === 'HIDDEN'
  const archived = project.status === 'ARCHIVED'

  return (
    <li className={`ap-row${hidden ? ' is-hidden' : ''}${dragged ? ' is-dragged' : ''}`} style={style}>
      {handle ? (
        <button
          type="button"
          id={handleId(project.slug)}
          className="ap-handle"
          aria-label={t('projects.move', { title: project.title })}
          {...handle}
        >
          <svg width="12" height="18" viewBox="0 0 12 18" fill="currentColor" aria-hidden="true">
            <path d="M1 1h3v3H1zM8 1h3v3H8zM1 7.5h3v3H1zM8 7.5h3v3H8zM1 14h3v3H1zM8 14h3v3H8z" />
          </svg>
        </button>
      ) : <span />}
      {project.imageUrl
        ? <img className="ap-thumb" src={project.imageUrl} alt="" loading="lazy" />
        : <div className="ap-thumb empty" aria-hidden="true" />}
      <div className="ap-info">
        <div className="ap-title">
          <Link viewTransition to={`/admin/projects/${project.slug}`}>{project.title}</Link>
          <span className={badge.className}>{badge.text}</span>
          {project.featured && <span className="ap-featured" title={t('projects.featured')}>★</span>}
        </div>
        <div className="ap-meta">
          /{project.slug} · {t('projects.meta', { date: new Date(project.updatedAt).toLocaleDateString(i18n.t('locale')) })}
          {clicks && <> · <span className="ap-clicks" title={t('projects.clicksTitle')}>{clicks}</span></>}
        </div>
      </div>
      <div className={confirmDelete ? 'ap-actions is-confirming' : 'ap-actions'}>
        {confirmDelete ? (
          <>
            <span className="ap-confirm">{t('projects.confirmDelete')}</span>
            <button type="button" className="ap-btn danger" disabled={busy} onClick={onDelete}>{t('projects.yesDelete')}</button>
            <button type="button" className="ap-btn" onClick={() => setConfirmDelete(false)}>{t('common.cancel')}</button>
          </>
        ) : (
          <>
            <Link viewTransition className="ap-btn ap-edit" to={`/admin/projects/${project.slug}`}>{t('common.edit')}</Link>
            <RowMenu label={t('projects.more', { title: project.title })} disabled={busy}>
              <Link viewTransition className="ap-edit-item" to={`/admin/projects/${project.slug}`}>{t('common.edit')}</Link>
              <button type="button" onClick={() => onStatus(hidden ? 'ACTIVE' : 'HIDDEN')}>
                {hidden ? t('projects.show') : t('projects.hide')}
              </button>
              <button type="button" onClick={() => onStatus(archived ? 'ACTIVE' : 'ARCHIVED')}>
                {archived ? t('projects.restore') : t('projects.archive')}
              </button>
              <button type="button" className="danger" onClick={() => setConfirmDelete(true)}>{t('common.remove')}</button>
            </RowMenu>
          </>
        )}
      </div>
    </li>
  )
}
