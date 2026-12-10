import { useQuery } from '@tanstack/react-query'
import { getProjects } from '../../api/client'
import ProjectCard from './ProjectCard'

export default function ProjectsSection() {
  const { data, isPending, error } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  })

  let content
  if (isPending) {
    content = <p className="muted">Laddar projekt...</p>
  } else if (error) {
    content = <p className="error">Kunde inte hämta projekt: {error.message}</p>
  } else if (data.length === 0) {
    content = <p className="muted">Inga projekt ännu.</p>
  } else {
    content = <div className="grid-cards">{data.map((p) => <ProjectCard key={p.slug} project={p} />)}</div>
  }

  return (
    <section id="projekt" className="section">
      <div className="section-head">
        <div>
          <span className="eyebrow">01 / Projekt</span>
          <h2>Saker jag har byggt</h2>
        </div>
      </div>
      {content}
    </section>
  )
}
