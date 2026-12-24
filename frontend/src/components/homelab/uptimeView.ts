// Given fil (fas 5): staplarna och texten för upptidshistoriken (heter inte uptimeBars.ts, det krockar med UptimeBars.tsx på Windows). Ändra inte i tasks.
import type { NodeUptime } from '../../api/types'
import i18n from '../../i18n'

export interface UptimeBar {
  key: string
  /** uptime-bar plus ok, warn, down eller none. */
  className: string
  /** Tooltip, t.ex. "2026-12-12: 99,3 %". */
  title: string
}

export interface UptimeView {
  bars: UptimeBar[]
  /** T.ex. "99,8 % uppe", eller "Historiken har precis börjat". */
  label: string
}

const percentText = (p: number) => `${p.toLocaleString(i18n.t('locale'), { maximumFractionDigits: 1 })} %`

function barClass(percent: number | null): string {
  if (percent === null) return 'uptime-bar none'
  if (percent >= 99) return 'uptime-bar ok'
  if (percent >= 90) return 'uptime-bar warn'
  return 'uptime-bar down'
}

/** En stapel per dag, äldst till vänster. Dagar utan stickprov är grå: okänt, inte nere. */
export function uptimeView(node: NodeUptime): UptimeView {
  const bars = node.days.map((d) => ({
    key: d.day,
    className: barClass(d.percent),
    title: `${d.day}: ${d.percent === null ? i18n.t('homelab.noData') : percentText(d.percent)}`,
  }))
  const label = node.percent === null
    ? i18n.t('homelab.historyStarted')
    : i18n.t('homelab.up', { percent: percentText(node.percent) })
  return { bars, label }
}
