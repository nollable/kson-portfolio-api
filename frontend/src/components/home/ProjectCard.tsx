import { Link } from 'react-router'
import type { Project, ProjectStatus } from '../../api/types'

interface ProjectCardProps {
  project: Project
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const badgeMap: Record<ProjectStatus, { text: string; className: string }> = {
    ACTIVE: { text: 'Live', className: 'badge live' },
    IN_PROGRESS: { text: 'Pågår', className: 'badge progress' },
    ARCHIVED: { text: 'Arkiverad', className: 'badge archived' }
  }

  const badge = badgeMap[project.status]

  let link: { href: string; text: string } | null = null
  if (project.demoUrl) {
    link = { href: project.demoUrl, text: 'Besök sidan →' }
  } else if (project.repoUrl) {
    link = { href: project.repoUrl, text: 'Koden på GitHub →' }
  }

  return (
    <article className={project.featured ? 'card featured' : 'card'}>
      {project.imageUrl
        ? <img className="card-image" src={project.imageUrl} alt={`Skärmdump av ${project.title}`} loading="lazy" />
        : <div className="card-image-empty">Skärmdump saknas</div>}
      <div className="card-body">
        <div className="card-title-row">
          <h3><Link to={`/projects/${project.slug}`}>{project.title}</Link></h3>
          <span className={badge.className}>{badge.text}</span>
        </div>
        <p className="card-text">{project.summary}</p>
        <ul className="tags">
          {project.techStack.map((t) => <li key={t}>{t}</li>)}
        </ul>
        {link && <a className="card-link" href={link.href}>{link.text}</a>}
      </div>
    </article>
  )
}
