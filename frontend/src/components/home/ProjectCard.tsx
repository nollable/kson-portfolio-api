import type { PointerEvent } from 'react'
import { Link } from 'react-router'
import type { Project } from '../../api/types'
import { statusBadge } from '../projects/projectText'
import { trackClick } from '../../api/stats'

interface ProjectCardProps {
  project: Project
}

// Sparar muspekarens position i kortet så att spotlight-glöden i CSS kan följa den.
function trackPointer(e: PointerEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const badge = statusBadge(project.status)

  let link: { href: string; text: string; kind: 'demo' | 'repo' } | null = null
  if (project.demoUrl) {
    link = { href: project.demoUrl, text: 'Besök sidan', kind: 'demo' }
  } else if (project.repoUrl) {
    link = { href: project.repoUrl, text: 'Koden på GitHub', kind: 'repo' }
  }

  return (
    <article className={project.featured ? 'card featured' : 'card'} onPointerMove={trackPointer}>
      {project.imageUrl
        ? (
          <div className="card-media">
            <img className="card-image" src={project.imageUrl} alt={`Skärmdump av ${project.title}`} loading="lazy" />
          </div>
        )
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
        {link && (
          <a className="card-link" href={link.href} onClick={() => trackClick(`project:${project.slug}:${link.kind}`)}>
            {link.text} <span className="arrow" aria-hidden="true">{'\u2192'}</span>
          </a>
        )}
      </div>
    </article>
  )
}
