// Speglar ProjectResponse.java. Instant serialiseras som ISO-sträng.
export type ProjectStatus = 'ACTIVE' | 'IN_PROGRESS' | 'ARCHIVED'

export interface Project {
  slug: string
  title: string
  summary: string
  description: string | null
  techStack: string[]
  repoUrl: string | null
  demoUrl: string | null
  status: ProjectStatus
  featured: boolean
  sortOrder: number
  createdAt: string
  updatedAt: string
  version: number
  /** HTTPS-URL eller sökväg på samma origin, t.ex. /images/projects/kson-rental.webp */
  imageUrl: string | null
}
