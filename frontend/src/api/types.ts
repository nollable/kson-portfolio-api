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
}
