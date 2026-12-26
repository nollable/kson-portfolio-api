import { useQuery } from '@tanstack/react-query'
import { getProjects } from '../../api/client'
import ProjectCard from './ProjectCard'
import SectionEyebrow from './SectionEyebrow'
import { useTranslation } from 'react-i18next'

export default function ProjectsSection() {
  const { t } = useTranslation()
  const { data, isPending, error } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  })

  let content
  if (isPending) {
    content = <p className="muted">{t('projects.loading')}</p>
  } else if (error) {
    content = <p className="error">{t('projects.error', { message: error.message })}</p>
  } else if (data.length === 0) {
    content = <p className="muted">{t('projects.empty')}</p>
  } else {
    content = <div className="grid-cards">{data.map((p) => <ProjectCard key={p.slug} project={p} />)}</div>
  }

  return (
    <section id="projekt" className="section">
      <div className="section-head">
        <div>
          <SectionEyebrow id="projekt">{t('projects.eyebrow')}</SectionEyebrow>
          <h2>{t('projects.heading')}</h2>
        </div>
      </div>
      {content}
    </section>
  )
}
