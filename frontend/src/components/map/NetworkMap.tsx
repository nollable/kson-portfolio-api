import type { MapState } from './topology'
import { Sprite } from './sprites'
import { Pulse } from './Pulse'
import { MAP_WIDTH, MAP_HEIGHT, PATHS, POS, statusClass, hotspots, tooltipFor, tooltipPosition } from './topology'
import { useState } from 'react'
import type { ReactNode } from 'react'

interface NetworkMapProps {
  map: MapState
  children?: ReactNode
}

export default function NetworkMap({ map, children }: NetworkMapProps) {
  const routerText = map.routerStatus === 'unknown' ? '...' : map.routerStatus.toUpperCase()
  const [tipId, setTipId] = useState<string | null>(null)
  const tip = tipId ? tooltipFor(tipId, map) : null

  return (
    <div className="map-scroll">
    <div className="map-wrap">
      <svg viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="img" aria-label="Nätverkskarta: besökare, Cloudflare, router och homelabbens maskiner med status">
        <path className={map.internet.cableClass} d={PATHS.internet} />
        <path className={map.tunnel.cableClass} d={PATHS.tunnel} />
        {map.machines.map((m) => (
          <path key={`cable-${m.machine.id}`} className={m.link.cableClass} d={PATHS.branch(m.machine.y)} />
        ))}
        <path className={map.trunkClass} d={PATHS.trunk} />
        <Pulse className={map.internet.pulseClass} duration={map.internet.pulseStyle.animationDuration} d={PATHS.internet} />
        <Pulse className={map.tunnel.pulseClass} duration={map.tunnel.pulseStyle.animationDuration} d={PATHS.tunnel} />
        {map.machines.map((m) => (
          <Pulse key={`pulse-${m.machine.id}`} className={m.link.pulseClass} duration={m.link.pulseStyle.animationDuration} d={PATHS.machine(m.machine.y)} />
        ))}
        <text className="tun" x={186} y={160}>INTERNET</text>
        <text className="tun" x={440} y={160}>CF TUNNEL</text>
        <text className="tun lan" x={782} y={258}>LAN · PRIVAT</text>

        <Sprite kind="laptop" cx={POS.you.x} cy={POS.you.y} />
        <text className="lbl" x={POS.you.x} y={232} textAnchor="middle">Du</text>
        <text className="st" x={POS.you.x} y={250} textAnchor="middle">BESÖKARE</text>

        <Sprite kind="cloud" cx={POS.cloudflare.x} cy={POS.cloudflare.y} />
        <text className="lbl" x={POS.cloudflare.x} y={232} textAnchor="middle">Cloudflare</text>
        <text className="st" x={POS.cloudflare.x} y={250} textAnchor="middle">ONLINE</text>

        <Sprite kind="router" cx={POS.router.x} cy={POS.router.y} className={map.routerStatus === 'offline' ? 'node off' : 'node'} />
        <text className="lbl" x={POS.router.x} y={232} textAnchor="middle">Router</text>
        <text className={statusClass(map.routerStatus)} x={POS.router.x} y={250} textAnchor="middle">{routerText}</text>

        {map.machines.map((m) => (
          <g key={m.machine.id}>
            <Sprite kind="pi" cx={POS.machineX} cy={m.machine.y} className={m.status === 'offline' ? 'node off' : 'node'} />
            <text className="lbl" x={POS.machineX} y={m.machine.y + 56} textAnchor="middle">{m.machine.label}</text>
            <text className={statusClass(m.status)} x={POS.machineX} y={m.machine.y + 74} textAnchor="middle">{m.statusText}</text>
          </g>
        ))}
      </svg>
      {hotspots().map((h) => (
        <button
          key={h.id}
          type="button"
          className="hot"
          style={{ left: h.left, top: h.top }}
          aria-label={`Visa status för ${h.label}`}
          onClick={() => setTipId(tipId === h.id ? null : h.id)}
          onMouseEnter={() => setTipId(h.id)}
          onMouseLeave={() => setTipId(null)}
          onFocus={() => setTipId(h.id)}
          onBlur={() => setTipId(null)}
        />
      ))}
      {tip && tipId && (
        <div className="tip" style={tooltipPosition(tipId)}>
          <div className="tip-name">{tip.name}</div>
          <div className={statusClass(tip.status)}>{tip.statusText}</div>
          {tip.rows.map((r) => (
            <div key={r.key} className="tip-row"><span>{r.key}</span><span>{r.value}</span></div>
          ))}
        </div>
      )}
      {children}
    </div>
    </div>
  )
}
