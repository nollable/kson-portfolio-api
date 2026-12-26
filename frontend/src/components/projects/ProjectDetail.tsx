import { Link } from 'react-router'
import { trackClick } from '../../api/stats'
import type { Project } from '../../api/types'
import { imageAlt, paragraphs, projectLinks, projectTexts, statusBadge } from './projectText'
import { useTranslation } from 'react-i18next'
import { useSections } from '../../site/sections'

export interface ProjectDetailProps {
  project: Project
}

export default function ProjectDetail({ project }: ProjectDetailProps) {
  const { t } = useTranslation()
  const showsProjects = useSections().includes('projekt')
  const badge = statusBadge(project.status)
  const links = projectLinks(project)
  const texts = projectTexts(project)

  // Både överst och underst: den som har läst klart ska inte behöva scrolla upp, särskilt på mobil.
  const back = (
    <Link viewTransition to={showsProjects ? '/#projekt' : '/'} className="px-btn back-link">
      {'\u2190'} {showsProjects ? t('project.all') : t('project.home')}
    </Link>
  )

  return (
    <article className="project-page">
      <div className="project-top">
        {back}
        <div className="project-head">
          <span className="eyebrow">{t('project.eyebrow')}</span>
          <div className="project-title-row">
            <h1>{project.title}</h1>
            <span className={badge.className}>{badge.text}</span>
          </div>
          <p className="project-lead">{texts.summary}</p>
        </div>
      </div>
      {project.imageUrl && <img className="project-shot" src={project.imageUrl} alt={imageAlt(project)} />}
      <div className="project-grid">
        <div className="project-text">
          {paragraphs(texts.description).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {(project.techStack.length > 0 || links.length > 0) && (
          <aside className="project-side">
            {project.techStack.length > 0 && (
              <>
                <h2>{t('project.builtWith')}</h2>
                <ul className="tags">
                  {project.techStack.map((tech) => (
                    <li key={tech}>{tech}</li>
                  ))}
                </ul>
              </>
            )}
            {links.length > 0 && (
              <>
                <h2>{t('project.links')}</h2>
                <div className="project-actions">
                  {links.map((l) => (
                    <a key={l.href} className={l.className} href={l.href} target="_blank" rel="noreferrer"
                      onClick={() => trackClick(`project:${project.slug}:${l.kind}`)}>
                      {l.text}
                    </a>
                  ))}
                </div>
              </>
            )}
          </aside>
        )}
      </div>
      {back}
    </article>
  )
}
