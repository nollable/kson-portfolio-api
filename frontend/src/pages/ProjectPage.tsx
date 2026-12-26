import { Link, useParams } from 'react-router'
import { useProject } from '../hooks/useProject'
import ProjectDetail from '../components/projects/ProjectDetail'
import { usePageView } from '../hooks/useTracking'
import { useTranslation } from 'react-i18next'

export default function ProjectPage() {
  const { t } = useTranslation()
  const { slug = '' } = useParams()
  const s = useProject(slug)
  // Räknas först när projektet finns, så felstavade adresser inte skickas.
  usePageView(s.project ? `page:projects:${s.project.slug}` : null)

  if (s.notFound) return (
    <div className="project-state">
      <h1>{t('project.notFound')}</h1>
      <Link viewTransition to="/" className="btn ghost">{'\u2190'} {t('project.home')}</Link>
    </div>
  )

  if (s.errorText) return (
    <div className="project-state">
      <p className="error">{s.errorText}</p>
      <Link viewTransition to="/" className="btn ghost">{'\u2190'} {t('project.home')}</Link>
    </div>
  )

  if (!s.project) return (
    <div className="project-state">
      <p className="muted">{t('project.loading')}</p>
    </div>
  )

  return (
    <ProjectDetail project={s.project} />
  )
}
