// Given fil (fas 2): terminal-lägets kommandon. Ändra inte i tasks.
// Allt är rena funktioner: Terminal.tsx skickar in kartans läge, projekten och health-svaret.
import type { Project, ProjectStatus } from '../../api/types'
import type { MapState } from '../map/topology'
import i18n from '../../i18n'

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

export const welcome = (): TerminalLine[] => [{ text: i18n.t('terminal.welcome'), kind: 'out' }]

const statusLabel = (status: ProjectStatus): string =>
  ({
    ACTIVE: '[live]',
    IN_PROGRESS: i18n.t('terminal.inProgress'),
    ARCHIVED: i18n.t('terminal.archived'),
    HIDDEN: i18n.t('terminal.hidden'),
  })[status]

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
  if (!ctx.projects) return i18n.t('terminal.loadingProjects')
  if (ctx.projects.length === 0) return i18n.t('terminal.noProjects')
  return ctx.projects
    .map((p) => {
      const url = (p.demoUrl ?? p.repoUrl ?? '').replace(/^https?:\/\//, '')
      return `${pad(p.slug, 16)}${pad(statusLabel(p.status), 14)}${url}`.trimEnd()
    })
    .join('\n')
}

const COMMANDS: Record<string, (ctx: TerminalContext) => string> = {
  help: () => i18n.t('terminal.commands', { list: 'whoami  status  uptime  projects  curl kson.nu/api/health  clear  exit' }),
  whoami: () => i18n.t('terminal.whoami'),
  status,
  uptime,
  projects,
  'curl kson.nu/api/health': (ctx) => ctx.health,
}

/** Tolkar en rad som användaren skrev. Okända kommandon ger ett felmeddelande, aldrig ett undantag. */
/** Kommandot för statistiken, t.ex. "whoami". null för allt annat, så att det någon skriver själv aldrig skickas. */
export function knownCommand(input: string): string | null {
  const c = input.trim().toLowerCase().replace(/\s+/g, ' ')
  return Object.hasOwn(COMMANDS, c) ? c.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : null
}

export function runCommand(input: string, ctx: TerminalContext): CommandResult {
  const c = input.trim().toLowerCase().replace(/\s+/g, ' ')
  if (c === 'exit') return { type: 'exit' }
  if (c === 'clear') return { type: 'clear' }
  // Den gömda vägen till adminsidan. Står inte i help. Låset är Cloudflare Access, det här är bara dörren.
  if (c === ADMIN_COMMAND) return { type: 'navigate', text: i18n.t('terminal.connecting'), href: '/admin/stats' }
  if (c === '') return { type: 'print', text: '' }
  if (c === 'sudo' || c.startsWith('sudo ')) return { type: 'print', text: i18n.t('terminal.sudo') }
  const command: ((ctx: TerminalContext) => string) | undefined = COMMANDS[c]
  return { type: 'print', text: command ? command(ctx) : i18n.t('terminal.notFound', { command: c }) }
}
