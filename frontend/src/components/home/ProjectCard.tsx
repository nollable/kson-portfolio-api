import type { PointerEvent } from 'react'
import { Link, useViewTransitionState } from 'react-router'
import type { Project } from '../../api/types'
import { projectTexts, statusBadge } from '../projects/projectText'
import { trackClick } from '../../api/stats'
import { useTranslation } from 'react-i18next'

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
  const { t } = useTranslation()
  // Bilden växer till den stora på projektsidan. Namnet får bara finnas på ett kort åt gången.
  const morphing = useViewTransitionState(`/projects/${project.slug}`)
  const badge = statusBadge(project.status)
  const trackOpen = () => trackClick(`project:${project.slug}:open`)

  let link: { href: string; text: string; kind: 'demo' | 'repo' } | null = null
  if (project.demoUrl) {
    link = { href: project.demoUrl, text: t('projects.visit'), kind: 'demo' }
  } else if (project.repoUrl) {
    link = { href: project.repoUrl, text: t('projects.code'), kind: 'repo' }
  }

  return (
    <article className={project.featured ? 'card featured' : 'card'} onPointerMove={trackPointer}>
      {/* Samma mål som rubriken. Därför hoppar Tab och skärmläsare över den, så att länken inte kommer två gånger. */}
      <Link
        viewTransition
        to={`/projects/${project.slug}`}
        className="card-media"
        style={morphing ? { viewTransitionName: 'project-shot' } : undefined}
        onClick={trackOpen}
        tabIndex={-1}
        aria-hidden="true"
      >
        {project.imageUrl
          ? <img className="card-image" src={project.imageUrl} alt="" loading="lazy" />
          : <span className="card-image-empty">{t('projects.noScreenshot')}</span>}
      </Link>
      <div className="card-body">
        <div className="card-title-row">
          <h3><Link viewTransition to={`/projects/${project.slug}`} onClick={trackOpen}>{project.title}</Link></h3>
          <span className={badge.className}>{badge.text}</span>
        </div>
        <p className="card-text">{projectTexts(project).summary}</p>
        <ul className="tags">
          {project.techStack.map((tech) => <li key={tech}>{tech}</li>)}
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
