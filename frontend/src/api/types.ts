import type { Features } from '../site/features'
import type { FigureClothes } from '../site/clothes'
import type { FigureMoves } from '../site/moves'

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
  /** Engelska texter. Tomma betyder att den svenska visas. */
  summaryEn: string
  descriptionEn: string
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
  summaryEn: string
  descriptionEn: string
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
// Kontraktet för homelab står i docs/PLAN-homelab.md: ändras bara om planen ändras. Maskinens adress, port, disk-sökväg
// och givare finns bara i AdminMachine.
export type MachineKind = 'PI' | 'LAPTOP' | 'SERVER'

/** RESTING: maskinen får vara avstängd och svarar inte. Det är inget avbrott. */
export type NodeState = 'ONLINE' | 'OFFLINE' | 'RESTING'

export interface HomelabNode {
  id: string
  displayName: string
  /** På svenska. */
  role: string
  /** null: den svenska visas även på engelska. */
  roleEn: string | null
  kind: MachineKind
  state: NodeState
  /** Temperaturen är varm härifrån, i grader. */
  tempWarn: number
  /** Ritas på kartan. */
  onMap: boolean
  /** Samma som state === 'ONLINE'. */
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

// Speglar HomelabHistoryResponse.java, GET /api/homelab/history.
/** Ett glapp har null, inte noll. */
export interface HistoryPoint {
  at: string
  cpuPercent: number | null
  tempC: number | null
  memPercent: number | null
}

export interface NodeHistory {
  id: string
  displayName: string
  /** Senaste dygnet, äldst först, högst 96. */
  points: HistoryPoint[]
}

/** Bara synliga maskiner. De dolda sparas också, men är aldrig med här. */
export interface HomelabHistory {
  nodes: NodeHistory[]
}

// Speglar MachineResponse.Status. Samma värden som i HomelabNode, även för en dold maskin. Svarar den inte är det de senast kända.
export type MachineStatus = Pick<HomelabNode,
  | 'state' | 'cpuPercent' | 'memPercent' | 'diskPercent' | 'tempC' | 'load1' | 'uptime' | 'containersRunning' | 'lastSeen'
>

// Speglar MachineResponse.java, /api/admin/machines. Listan har även de dolda, i ordning.
export interface AdminMachine {
  id: string
  displayName: string
  role: string
  roleEn: string | null
  kind: MachineKind
  /** IPv4, aldrig en URL eller ett namn. */
  address: string
  port: number
  /** Disken som visas, med namnet den har i Glances. */
  diskMount: string | null
  /** Givaren som visas, med namnet den har i Glances. */
  tempSensor: string | null
  /** Får vara avstängd. */
  maySleep: boolean
  visible: boolean
  onMap: boolean
  /** 40 till 100. */
  tempWarn: number
  position: number
  version: number
  /** null tills maskinen har lästs av första gången. */
  status: MachineStatus | null
}

// Speglar MachineRequest.java. Id skapas ur namnet och ordningen har en egen adress. version krävs vid PUT.
export type MachineInput = Omit<AdminMachine, 'id' | 'position' | 'version' | 'status'> & { version?: number }

// Speglar MachineOrderRequest.java, PUT /api/admin/machines/order. Alla maskiner exakt en gång, även de dolda.
export interface MachineOrder {
  ids: string[]
}

// Speglar MachineTestRequest.java, POST /api/admin/machines/test.
export interface MachineTestInput {
  address: string
  port: number
}

export type MachineTestError = 'UNREACHABLE' | 'NOT_GLANCES' | 'WRONG_VERSION'

export interface MachineTestMetrics {
  cpuPercent: number
  memPercent: number
  load1: number
  uptime: string | null
  containersRunning: number | null
}

/** En disk att välja som diskMount. */
export interface MachineDisk {
  mount: string
  sizeBytes: number
  usedPercent: number
}

/** En givare att välja som tempSensor. */
export interface MachineSensor {
  label: string
  tempC: number
}

// Speglar MachineTestResponse.java.
export type MachineTestResult =
  | { error: null; metrics: MachineTestMetrics; disks: MachineDisk[]; sensors: MachineSensor[] }
  | { error: MachineTestError; metrics: null; disks: null; sensors: null }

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
  /** Repots namn, utan ägaren. */
  repo: string
  /** null när tiden inte är känd. */
  testsSeconds: number | null
  buildSeconds: number | null
}

export interface DeployHistory {
  fetchedAt: string
  stale: boolean
  available: boolean
  deploys: Deploy[]
}

// Speglar DeployCalendarResponse.java, GET /api/deploys/calendar.
/** Deployer en dag i svensk tid, "YYYY-MM-DD". */
export interface DeployDay {
  day: string
  count: number
}

/** 140 dagar, äldst först och utan luckor. */
export interface DeployCalendar {
  days: DeployDay[]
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
  details: StatsDetails
}

/** Besökare per dag summerat, klick (en gång per besökare, knapp och dag) och besökare per dag som klickade. */
export interface StatsTotals {
  visits: number
  clicks: number
  clickers: number
  /** Meddelanden via kontaktformuläret. */
  messages: number
}

/** Besökare en dag, en gång per besökare. */
export interface DayVisits {
  day: string
  visits: number
}

/** weekday 1 = måndag till 7 = söndag, hour 0-23 i statistikens tidszon. Timmar utan besök saknas. */
export interface StatsHour {
  weekday: number
  hour: number
  count: number
  /** Dagarna besöken gjordes, nyast först. */
  days: DayVisits[]
}

/** En spårbar länk (?ref=kod). places är städer, eller länder när staden saknas. */
export interface StatsCampaign {
  code: string
  visits: number
  lastVisit: string | null
  places: string[]
  clicks: StatsCount[]
}

export type SiteArea = 'GARAGE' | 'PROJECTS' | 'CONTACT' | 'HOMELAB' | 'START'

/** En del av sajten. reached är besökarna som kom dit, clickers de av dem som klickade på något där. */
export interface AreaStats {
  id: SiteArea
  reached: number
  clickers: number
  /** Förra perioden. */
  previousClickers: number
  clicks: StatsCount[]
}

/** Allt som lades till i statistik v2. cities har etiketter som "Stockholm, SE". */
export interface StatsDetails {
  pages: StatsCount[]
  sections: StatsCount[]
  countries: StatsCount[]
  cities: StatsCount[]
  campaigns: StatsCampaign[]
  hours: StatsHour[]
  current: StatsTotals
  /** Lika lång period direkt innan. */
  previous: StatsTotals
  /** Senaste händelsen av något slag, null innan den första. */
  lastSeen: string | null
  /** Dagen med flest besökare någonsin, null innan första besöket. */
  bestDay: DayVisits | null
  areas: AreaStats[]
}

// Speglar RecentVisitResponse.java. En besökares dag, nyast först. Allt utom tiderna och listorna kan vara null.
export interface RecentVisit {
  firstSeen: string
  lastSeen: string
  referrer: string | null
  campaign: string | null
  country: string | null
  region: string | null
  city: string | null
  os: string | null
  browser: string | null
  device: string | null
  pages: string[]
  sections: string[]
  clicks: string[]
}

// Speglar CvStatusResponse.java. available gäller något av språken, updatedAt det svenska. null när det inte finns.
export interface CvStatus {
  available: boolean
  updatedAt: string | null
  /** Det engelska CV:t. */
  updatedAtEn: string | null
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

/** En spårbar länk (kson.nu/?r=kod) med anteckningar om ansökan och allt som hänt på den. */
export interface TrackedLink {
  code: string
  /** null för en kod som öppnats innan någon skrivit en anteckning. */
  company: string | null
  role: string | null
  /** yyyy-mm-dd */
  sentOn: string | null
  createdAt: string
  visits: number
  lastVisit: string | null
  places: string[]
  clicks: StatsCount[]
  /** Besökare per dag via länken, äldst först. Dagar utan besök saknas. */
  days: DayVisits[]
}

export interface TrackedLinkInput {
  company: string
  role: string | null
  sentOn: string | null
}

/** En text på båda språken. Ett tomt språk betyder att standardtexten gäller. */
export interface Translated {
  sv: string
  en: string
}

/** Ett steg i tidslinjen under Om mig. */
export interface TimelineItem {
  when: Translated
  title: Translated
  text: Translated
}

/** null eller saknad betyder standardlistan. En tom lista är tom. */
export interface SiteLists {
  timeline?: TimelineItem[] | null
  offline?: Translated[] | null
  /** Pratbubblans repliker. */
  lines?: Translated[] | null
}

export type SituationType = 'JOB_SEEKING' | 'INTERNSHIP' | 'EMPLOYED' | 'VACATION' | 'CUSTOM'

export interface Situation {
  type: SituationType
  /** Sista dagen type gäller, "2026-12-31". Därefter gäller then. */
  until: string | null
  then: SituationType | null
  /** Texten för CUSTOM. */
  custom: Translated | null
}

export type SectionId = 'hero' | 'karta' | 'projekt' | 'homelab' | 'om'

/** En sektion på startsidan. Platsen i listan är platsen på sidan. */
export interface SectionSetting {
  id: SectionId
  visible: boolean
}

/** AUTO följer datumet, FIXED är alltid temat i name och NEUTRAL är sidans vanliga färger. name är null utom vid FIXED. */
export interface Theme {
  mode: 'AUTO' | 'FIXED' | 'NEUTRAL'
  name: string | null
}

/** Prylarna i garaget som går att stänga av. Samma namn som GarageSettings.ITEMS i backend. */
export type GarageItem =
  | 'engine' | 'air' | 'sofa' | 'speakers' | 'arcade' | 'pool' | 'desk' | 'bike' | 'printer' | 'rack'

export interface GarageSettings {
  /** Raden med hojar eller rummet snett uppifrån. Standard är CLASSIC. */
  view: 'CLASSIC' | 'ROOM'
  /** AUTO är KSON på dagen och NEON på kvällen. Standard är AUTO. */
  style: 'AUTO' | 'KSON' | 'BRICK' | 'NEON'
  /** Pynt efter temat. Standard är på. */
  decor: boolean
  /** En pryl som saknas är på. */
  items: Partial<Record<GarageItem, boolean>>
}

/** Hur maskinerna visas. GAUGES är standard. */
export type HomelabView = 'GAUGES' | 'RACK' | 'TERMINAL' | 'CURVES' | 'PIXEL' | 'TILES' | 'TACHO' | 'ORBIT'

/** Hur deployerna visas. ROCKETS är standard. */
export type DeployView = 'ROCKETS' | 'PIPELINE' | 'LAUNCH' | 'CALENDAR' | 'LOG' | 'CONTAINERS'

export interface HomelabSettings {
  view: HomelabView
  deployView: DeployView
  /** Om besökare själva får byta vy. Standard är av. */
  visitorsCanSwitch: boolean
}

/**
 * Startsidans inställningar, hela dokumentet i docs/PLAN-startsida.md. Det som inte står här används inte än
 * och skickas tillbaka orört när utkastet sparas.
 */
export interface SiteSettings {
  /** Bara det som skiljer sig från sv.json och en.json, t.ex. "hero.title". */
  texts: Record<string, Translated>
  /** Delar som är av eller på. En del som saknas är på. */
  features?: Partial<Features>
  lists?: SiteLists
  /** En sektion som saknas syns, sist på sidan. */
  sections?: SectionSetting[]
  situation?: Situation
  /** Saknas det gäller AUTO. */
  theme?: Theme
  figure?: Partial<FigureClothes & FigureMoves>
  /** Vädret på figuren och i pratbubblan. Är på om det saknas. */
  weather?: { enabled: boolean }
  /** Garaget på /mc. Det som saknas har standardvärdet. */
  garage?: Partial<GarageSettings>
  /** Utseendet på homelab-delen. Det som saknas har standardvärdet. */
  homelab?: Partial<HomelabSettings>
}

/** Utkastet i admin. version skickas med vid nästa ändring, annars blir det 409. */
export interface SiteDraft {
  settings: SiteSettings
  /** false när settings är det som redan är publicerat. */
  hasDraft: boolean
  version: number
  updatedAt: string | null
}

/** En publicerad version av startsidan. */
export interface SiteVersion {
  id: number
  publishedAt: string
  name: string | null
  comment: string | null
}

/** Samma som WeatherType i backend. SLEET är snöblandat regn. */
export type WeatherType = 'CLEAR' | 'CLOUDY' | 'FOG' | 'RAIN' | 'THUNDER' | 'SLEET' | 'SNOW'

/** Vädret i Stockholm, från SMHI via backend. */
export interface Weather {
  temperature: number
  type: WeatherType
  /** Tiden som vädret gäller. */
  time: string
}

export type WeatherResponse = ({ available: true } & Weather) | { available: false }

// Mc-garaget. Kontraktet i docs/PLAN-mc.md och docs/PLAN-mc2.md: ändras bara om planen ändras. Speglas av records i adapter.in.web.
export type MotorcycleStatus = 'RIDING' | 'DONE' | 'IN_PROGRESS' | 'RENOVATING' | 'PLANNED' | 'SOLD'
export type FallbackShape = 'CHOPPER' | 'NAKED' | 'SPORT'
export type GarageSpot = 'LEFT_1' | 'LEFT_2' | 'LEFT_3' | 'RIGHT_1' | 'RIGHT_2' | 'RIGHT_3' | 'LIFT'
export type EngineSound = 'V_TWIN' | 'FOUR' | 'SINGLE' | 'NONE'
export type LogCategory = 'ENGINE' | 'ELECTRICAL' | 'CHASSIS' | 'PAINT' | 'OTHER'
export type LogImageRole = 'NORMAL' | 'BEFORE' | 'AFTER'

/** En del av en motor som hörs en gång, i motorns fil eller en egen. Tider i sekunder in i filen. */
export interface SoundPart { audioUrl: string; start: number; end: number }

export type SoundCategory = 'ENGINE' | 'MUSIC' | 'EFFECT' | 'AMBIENCE'
/** Var i garaget ett ljud hörs. */
export type SoundPlacement = 'SPEAKERS' | 'BACKGROUND' | 'LAMP' | 'POOL'

/** Ett ljud ur biblioteket. Det börjar på start, och går från loopEnd tillbaka till loopStart tills någon stänger av. */
export interface SoundClip {
  id: string
  name: string
  category: SoundCategory
  /** null: bara sparat, eller en motor som väljs på hojen. */
  placement: SoundPlacement | null
  audioUrl: string
  start: number
  /** Där en motors start slutar. null: den går rakt in i slingan. */
  startEnd: number | null
  loopStart: number
  loopEnd: number
  /** 1 är som i filen. */
  volume: number
  /** Gaspådraget. */
  rev: SoundPart | null
  /** När hojen åker iväg. */
  leave: SoundPart | null
  /** Visas i garaget, för licenser som kräver det. */
  credit: string
  sourceUrl: string
  version: number
}

export interface Lamp { x: number; y: number; w: number; h: number }
/** Navens mitt och fälgarnas radie, i pixelbildens egna pixlar. */
export interface Wheels { rearX: number; rearY: number; frontX: number; frontY: number; radius: number }
export interface Sprite { imageUrl: string; lamp: Lamp | null; wheels: Wheels | null }
export interface SpecRow { label: string; labelEn: string; value: string; valueEn: string }

/** Ett kort i garaget eller en tavla på väggen. */
export interface MotorcycleCard {
  slug: string
  name: string
  modelYear: number | null
  summary: string
  summaryEn: string
  status: MotorcycleStatus
  acquiredYear: number | null
  soldYear: number | null
  /** Platsen på golvet. null: hojen har ingen, eller är såld. */
  garageSpot: GarageSpot | null
  engineSound: EngineSound
  /** null: hojen har det enkla ljudet i engineSound. */
  engineRecording: SoundClip | null
  fallbackShape: FallbackShape
  /** null: visa reservhojen för fallbackShape. */
  sprite: Sprite | null
}

/** FEATURED syns på hojens sida, NORMAL bara bland alla bilder och i loggen, och HIDDEN bara i admin. */
export type ImageVisibility = 'FEATURED' | 'NORMAL' | 'HIDDEN'

export interface MotorcycleImage {
  id: string
  imageUrl: string
  width: number
  height: number
  alt: string
  altEn: string
  cover: boolean
  visibility: ImageVisibility
}

/** Ett foto ur galleriet, i ett inlägg i loggen. */
export interface LogImage {
  image: MotorcycleImage
  role: LogImageRole
  /** Syns när inlägget är ihopfällt. Högst fyra per inlägg. */
  thumbnail: boolean
  /** Vad bilden visar just den gången. */
  caption: string
  captionEn: string
}

export interface LogEntry {
  id: string
  date: string // YYYY-MM-DD
  category: LogCategory
  title: string
  titleEn: string
  body: string
  bodyEn: string
  images: LogImage[]
  version: number
}

export interface MotorcycleDetail extends MotorcycleCard {
  description: string
  descriptionEn: string
  fuseBox: boolean
  specs: SpecRow[]
  images: MotorcycleImage[] // i ordning
  log: LogEntry[]           // nyast först
}

/** Senaste ur loggen på /mc. */
export interface LatestLogEntry {
  id: string
  date: string
  title: string
  titleEn: string
  motorcycleSlug: string
  motorcycleName: string
}

export interface AdminMotorcycle extends MotorcycleDetail {
  hidden: boolean
  sortOrder: number
  version: number
  createdAt: string
  updatedAt: string
}

/** Spelen på sajten, med samma namn som backendens Game. */
export type GameId = 'k-race' | 'cones' | 'snake' | 'router'

/** players är en gång per flik och dag. finished är rundor som spelades klart. */
export interface GameTotals {
  game: GameId
  players: number
  rounds: number
  finished: number
  seconds: number
}

export interface GameRound {
  id: string
  game: GameId
  track: string | null
  bike: string | null
  seconds: number
  finished: boolean
  startedAt: string
  country: string | null
  city: string | null
  device: string
}

/** tracks och bikes är rundor i K-race. recent är de senaste rundorna, nyast först. */
export interface GameStats {
  games: GameTotals[]
  tracks: StatsCount[]
  bikes: StatsCount[]
  recent: GameRound[]
}
