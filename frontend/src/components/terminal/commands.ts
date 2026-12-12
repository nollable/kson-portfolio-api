// Given fil (fas 2): terminal-lägets kommandon. Ändra inte i tasks.
// Allt är rena funktioner: Terminal.tsx skickar in kartans läge, projekten och health-svaret.
import type { Project, ProjectStatus } from '../../api/types'
import type { MapState } from '../map/topology'

export interface TerminalLine {
  text: string
  /** 'cmd' = det användaren skrev (vit text), 'out' = svaret (grön text). */
  kind: 'cmd' | 'out'
}

export interface TerminalContext {
  map: MapState
  projects: Project[] | undefined
  /** Färdig text för curl-kommandot, t.ex. '{"status":"UP"}'. */
  health: string
}

export type CommandResult =
  | { type: 'print'; text: string }
  | { type: 'clear' }
  | { type: 'exit' }
  /** Skriver text och laddar sedan om sidan på href (riktig sidladdning, så att Cloudflare Access hinner fråga). */
  | { type: 'navigate'; text: string; href: string }

export const PROMPT = 'andreas@pi5:~$'

const ADMIN_COMMAND = 'ssh admin@kson.nu'

export const WELCOME: TerminalLine[] = [{ text: 'välkommen till kson.nu. skriv help för kommandon.', kind: 'out' }]

const STATUS_LABEL: Record<ProjectStatus, string> = {
  ACTIVE: '[live]',
  IN_PROGRESS: '[pågår]',
  ARCHIVED: '[arkiverad]',
  HIDDEN: '[dold]',
}

const pad = (s: string, width: number) => s.padEnd(width)

function status(ctx: TerminalContext): string {
  const lines = ctx.map.machines.map((m) => {
    const name = pad(m.machine.id, 14)
    if (m.status !== 'online') return `${name}${m.statusText}`
    const n = m.node
    const cpu = n?.cpuPercent != null ? `${Math.round(n.cpuPercent)}% cpu` : ''
    const temp = n?.tempC != null ? `${Math.round(n.tempC)}°C` : ''
    return `${name}ONLINE  ${cpu}  ${temp}`.trimEnd()
  })
  const router = ctx.map.routerStatus === 'unknown' ? '...' : ctx.map.routerStatus.toUpperCase()
  lines.push(`${pad('router', 14)}${router}`)
  return lines.join('\n')
}

function uptime(ctx: TerminalContext): string {
  return ctx.map.machines
    .map((m) => `${pad(m.machine.id, 14)}${m.status === 'online' && m.node?.uptime ? m.node.uptime : '–'}`)
    .join('\n')
}

function projects(ctx: TerminalContext): string {
  if (!ctx.projects) return 'hämtar projekt...'
  if (ctx.projects.length === 0) return 'inga projekt ännu.'
  return ctx.projects
    .map((p) => {
      const url = (p.demoUrl ?? p.repoUrl ?? '').replace(/^https?:\/\//, '')
      return `${pad(p.slug, 16)}${pad(STATUS_LABEL[p.status], 12)}${url}`.trimEnd()
    })
    .join('\n')
}

const COMMANDS: Record<string, (ctx: TerminalContext) => string> = {
  help: () => 'kommandon: whoami  status  uptime  projects  curl kson.nu/api/health  clear  exit',
  whoami: () => 'andreas · backend-utvecklare (java, spring boot)\nf.d. plc- och robotprogrammerare · stockholm',
  status,
  uptime,
  projects,
  'curl kson.nu/api/health': (ctx) => ctx.health,
}

/** Tolkar en rad som användaren skrev. Okända kommandon ger ett felmeddelande, aldrig ett undantag. */
export function runCommand(input: string, ctx: TerminalContext): CommandResult {
  const c = input.trim().toLowerCase().replace(/\s+/g, ' ')
  if (c === 'exit') return { type: 'exit' }
  if (c === 'clear') return { type: 'clear' }
  // Den gömda vägen till adminsidan. Står inte i help. Låset är Cloudflare Access, det här är bara dörren.
  if (c === ADMIN_COMMAND) return { type: 'navigate', text: 'ansluter till kson.nu...\nautentisering krävs.', href: '/admin/stats' }
  if (c === '') return { type: 'print', text: '' }
  if (c === 'sudo' || c.startsWith('sudo ')) return { type: 'print', text: 'snyggt försök.' }
  const command: ((ctx: TerminalContext) => string) | undefined = COMMANDS[c]
  return { type: 'print', text: command ? command(ctx) : `kommandot hittades inte: ${c}. skriv help.` }
}
