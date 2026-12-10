import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getProjects } from '../api/client'

export default function ProjectsPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
  })

  if (isPending) return <p className="muted">Laddar projekt...</p>
  if (error) return <p className="error">Kunde inte hämta projekt: {error.message}</p>
  if (data.length === 0) return <p className="muted">Inga projekt ännu.</p>

  return (
    <section>
      <h1>Projekt</h1>
      <ul className="project-list">
        {data.map((p) => (
          <li key={p.slug} className={p.featured ? 'card featured' : 'card'}>
            {p.imageUrl && <img className="thumb" src={p.imageUrl} alt="" loading="lazy" />}
            <Link to={`/projects/${p.slug}`}>
              <h2>{p.title}</h2>
            </Link>
            <p>{p.summary}</p>
            <ul className="tags">
              {p.techStack.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}
