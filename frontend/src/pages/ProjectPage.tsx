import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ApiError, getProject } from '../api/client'

export default function ProjectPage() {
  const { slug = '' } = useParams()
  const { data, isPending, error } = useQuery({
    queryKey: ['project', slug],
    queryFn: () => getProject(slug),
    // 404 betyder att projektet inte finns; ingen idé att försöka igen.
    retry: (count, err) => !(err instanceof ApiError && err.status === 404) && count < 2,
  })

  if (isPending) return <p className="muted">Laddar...</p>
  if (error instanceof ApiError && error.status === 404) {
    return (
      <p>
        Projektet finns inte. <Link to="/">Tillbaka</Link>
      </p>
    )
  }
  if (error) return <p className="error">Något gick fel: {error.message}</p>

  return (
    <article>
      <Link to="/">&larr; Alla projekt</Link>
      <h1>{data.title}</h1>
      <p className="lead">{data.summary}</p>
      {data.imageUrl && <img className="hero-image" src={data.imageUrl} alt={`Skärmdump av ${data.title}`} />}
      {data.description && <p>{data.description}</p>}
      <ul className="tags">
        {data.techStack.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="links">
        {data.repoUrl && <a href={data.repoUrl} target="_blank" rel="noreferrer">Kod</a>}
        {data.demoUrl && <a href={data.demoUrl} target="_blank" rel="noreferrer">Demo</a>}
      </p>
    </article>
  )
}
