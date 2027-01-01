import { trackClick } from '../../api/stats'
import type { MapState } from './topology'
import { Sprite } from './sprites'
import { Pulse } from './Pulse'
import { statusClass, tooltipFor } from './topology'
import { mapLayout, MapLayoutContext } from './layout'
import { OVERCLOCK_TARGET } from '../../fx/overclock'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

/** Längre namn kortas på kartan så att de inte går in i varandra. Rutan och knapparna har hela namnet. */
const LABEL_MAX = 18
const short = (label: string) => (label.length > LABEL_MAX ? `${label.slice(0, LABEL_MAX - 1).trimEnd()}…` : label)

interface NetworkMapProps {
  map: MapState
  children?: ReactNode
}

export default function NetworkMap({ map, children }: NetworkMapProps) {
  const { t } = useTranslation()
  const routerText = map.routerStatus === 'unknown' ? '...' : map.routerStatus.toUpperCase()
  const [tipId, setTipId] = useState<string | null>(null)
  const tip = tipId ? tooltipFor(tipId, map) : null
  // Under 640 px blir den liggande kartan för liten att läsa, då ritas den stående i stället.
  const narrow = useMediaQuery('(max-width: 640px)')
  const L = mapLayout(narrow, map.machines.length, map.machines.findIndex((m) => m.machine.id === OVERCLOCK_TARGET))
  const P = L.paths
  const T = L.texts

  const node = (pt: { x: number; y: number }, label: string, sClass: string, sText: string, dy = 0) => (
    <>
      <text className="lbl" x={pt.x} y={pt.y + L.labelDy + dy} textAnchor="middle">{label}</text>
      <text className={sClass} x={pt.x} y={pt.y + L.statusDy + dy} textAnchor="middle">{sText}</text>
    </>
  )

  return (
    <MapLayoutContext.Provider value={L}>
    <div className={L.vertical ? 'map-wrap vertical' : 'map-wrap'}>
      <svg viewBox={`0 0 ${L.width} ${L.height}`} role="img" aria-label={t('map.label')}>
        <path className={map.internet.cableClass} d={P.internet} />
        <path className={map.tunnel.cableClass} d={P.tunnel} />
        {/* Grenar på samma sida delar en bit. De trasiga ritas först, så att en nere maskin inte färgar den biten. */}
        {map.machines
          .map((m, i) => ({ m, i }))
          .sort((a, b) => Number(b.m.link.cableClass !== 'cable') - Number(a.m.link.cableClass !== 'cable'))
          .map(({ m, i }) => (
            <path key={`cable-${m.machine.id}`} className={m.link.cableClass} d={P.branch(i)} />
          ))}
        {map.machines.length > 0 && <path className={map.trunkClass} d={P.trunk} />}
        <Pulse className={map.internet.pulseClass} duration={map.internet.pulseStyle.animationDuration} d={P.internet} />
        <Pulse className={map.tunnel.pulseClass} duration={map.tunnel.pulseStyle.animationDuration} d={P.tunnel} />
        {map.machines.map((m, i) => (
          <Pulse key={`pulse-${m.machine.id}`} className={m.link.pulseClass} duration={m.link.pulseStyle.animationDuration} d={P.machine(i)} />
        ))}
        <text className="tun" x={T.internet.x} y={T.internet.y} textAnchor={T.internet.anchor}>INTERNET</text>
        <text className="tun" x={T.tunnel.x} y={T.tunnel.y} textAnchor={T.tunnel.anchor}>CF TUNNEL</text>
        {map.machines.some((m) => !m.machine.public) && (
          <text className="tun lan" x={T.lan.x} y={T.lan.y} textAnchor={T.lan.anchor}>{t('map.private')}</text>
        )}

        <Sprite kind="laptop" cx={L.you.x} cy={L.you.y} />
        {node(L.you, t('map.you'), 'st', t('map.visitor'))}

        <Sprite kind="cloud" cx={L.cloudflare.x} cy={L.cloudflare.y} />
        {node(L.cloudflare, 'Cloudflare', 'st', 'ONLINE')}

        <Sprite kind="router" cx={L.router.x} cy={L.router.y} className={map.routerStatus === 'offline' ? 'node off' : 'node'} />
        {node(L.router, 'Router', statusClass(map.routerStatus), routerText)}

        {map.machines.map((m, i) => {
          const pt = L.machine(i)
          return (
            <g key={m.machine.id}>
              <Sprite kind={m.machine.kind === 'LAPTOP' ? 'laptop' : 'pi'} cx={pt.x} cy={pt.y} className={m.status === 'online' ? 'node' : 'node off'} />
              {node(pt, short(m.machine.label), statusClass(m.status), m.statusText, 4)}
            </g>
          )
        })}
      </svg>
      {L.hotspots(map.machines).map((h) => (
        <button
          key={h.id}
          type="button"
          className="hot"
          style={{ left: h.left, top: h.top }}
          aria-label={t('map.showStatus', { name: h.label })}
          onClick={() => { trackClick(`fun:map:${h.id}`); setTipId(tipId === h.id ? null : h.id) }}
          onMouseEnter={() => setTipId(h.id)}
          onMouseLeave={() => setTipId(null)}
          onFocus={() => setTipId(h.id)}
          onBlur={() => setTipId(null)}
        />
      ))}
      {tip && tipId && (
        <div className="tip" style={L.tooltip(tipId, map.machines)}>
          <div className="tip-name">{tip.name}</div>
          <div className={statusClass(tip.status)}>{tip.statusText}</div>
          {tip.rows.map((r) => (
            <div key={r.key} className="tip-row"><span>{r.key}</span><span>{r.value}</span></div>
          ))}
        </div>
      )}
      {children}
    </div>
    </MapLayoutContext.Provider>
  )
}
