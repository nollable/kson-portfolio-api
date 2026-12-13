import { Link, useParams } from 'react-router'
import { useProject } from '../hooks/useProject'
import ProjectDetail from '../components/projects/ProjectDetail'
import { usePageView } from '../hooks/useTracking'

export default function ProjectPage() {
  const { slug = '' } = useParams()
  const s = useProject(slug)
  // Räknas först när projektet finns, så felstavade adresser inte skickas.
  usePageView(s.project ? `page:projects:${s.project.slug}` : null)

  if (s.notFound) return (
    <div className="project-state">
      <h1>Projektet finns inte</h1>
      <Link to="/" className="btn ghost">{'\u2190'} Till startsidan</Link>
    </div>
  )

  if (s.errorText) return (
    <div className="project-state">
      <p className="error">{s.errorText}</p>
      <Link to="/" className="btn ghost">{'\u2190'} Till startsidan</Link>
    </div>
  )

  if (!s.project) return (
    <div className="project-state">
      <p className="muted">Laddar projektet...</p>
    </div>
  )

  return (
    <ProjectDetail project={s.project} />
  )
}
