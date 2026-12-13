// Speglar ProjectResponse.java. Instant serialiseras som ISO-sträng.
// HIDDEN syns bara i admin. ARCHIVED syns publikt, sist och med grå etikett.
export type ProjectStatus = 'ACTIVE' | 'IN_PROGRESS' | 'ARCHIVED' | 'HIDDEN'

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

// Speglar ProjectRequest.java. version krävs vid PUT och ignoreras vid POST.
export interface ProjectInput {
  slug: string
  title: string
  summary: string
  description: string
  techStack: string[]
  repoUrl: string | null
  demoUrl: string | null
  status: ProjectStatus
  featured: boolean
  sortOrder: number
  version?: number
  imageUrl: string | null
}

// Speglar RepoSuggestionResponse.java. slug och demoUrl kan saknas.
export interface RepoSuggestion {
  title: string
  slug: string | null
  summary: string
  techStack: string[]
  repoUrl: string
  demoUrl: string | null
  imageUrl: string
}

// Speglar HomelabSummaryResponse.java. Instant = ISO-sträng, Double/Integer kan vara null.
export interface HomelabNode {
  id: string
  displayName: string
  role: string
  online: boolean
  cpuPercent: number | null
  memPercent: number | null
  diskPercent: number | null
  tempC: number | null
  load1: number | null
  uptime: string | null
  containersRunning: number | null
  lastSeen: string | null
}

export interface HomelabSensor {
  label: string
  value: string
  unit: string
}

export interface HomelabCluster {
  nodesReady: number
  nodesTotal: number
  podsRunning: number
  cpuUsagePercent: number
}

export interface HomelabSummary {
  status: string
  fetchedAt: string
  stale: boolean
  sensors: HomelabSensor[]
  cluster: HomelabCluster | null
  nodes: HomelabNode[]
}

// Speglar VisitorResponse.java.
export interface VisitorCount {
  count: number
}

// Speglar DeployHistoryResponse.java. Deployerna kommer nyast först.
export type DeployOutcome = 'SUCCEEDED' | 'FAILED' | 'CANCELLED' | 'RUNNING'

export interface Deploy {
  sha: string
  shortSha: string
  message: string
  startedAt: string
  durationSeconds: number
  outcome: DeployOutcome
  failedStep: string | null
  url: string | null
}

export interface DeployHistory {
  fetchedAt: string
  stale: boolean
  available: boolean
  deploys: Deploy[]
}

// Speglar StatsResponse.java. Datum är "YYYY-MM-DD", dagarna kommer äldst först och utan luckor.
export interface StatsDay {
  day: string
  visits: number
  clicks: number
}

export interface StatsCount {
  label: string
  count: number
}

export interface AdminStats {
  from: string
  to: string
  totalVisits: number
  totalClicks: number
  days: StatsDay[]
  clicks: StatsCount[]
  os: StatsCount[]
  browsers: StatsCount[]
  devices: StatsCount[]
  /** Varifrån besöken kom, som domän. "direkt" = utan referrer. */
  referrers: StatsCount[]
}

// Speglar CvStatusResponse.java. updatedAt är null när inget CV finns.
export interface CvStatus {
  available: boolean
  updatedAt: string | null
}

// Speglar UptimeResponse.java. percent är 0-100, null när det saknas stickprov den dagen.
export interface UptimeDay {
  day: string
  percent: number | null
}

export interface NodeUptime {
  id: string
  displayName: string
  percent: number | null
  days: UptimeDay[]
}

export interface UptimeResponse {
  nodes: NodeUptime[]
}

// Given fil (fas 6): kontaktformuläret och inkorgen. Ändra inte i tasks.

/** Kontaktformulärets fält, POST /api/contact. website är honeypot-fältet och ska alltid skickas tomt. */
export interface ContactInput {
  name: string
  email: string
  subject: string
  message: string
  company: string
  website: string
}

/** Fälten som valideras och visas med felmeddelande. */
export type ContactField = 'name' | 'email' | 'subject' | 'message' | 'company'

/** Ett meddelande i admininkorgen, GET /api/admin/contact-messages (nyast först). */
export interface ContactMessageItem {
  id: number
  name: string
  email: string
  subject: string
  message: string
  company: string | null
  /** ISO-tid, t.ex. 2026-12-13T10:00:00Z */
  receivedAt: string
  read: boolean
}
