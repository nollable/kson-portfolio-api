// Given fil: pixel-sprites för kartan. Varje sprite är 64x64 och ritas med övre vänstra hörnet i (x, y).
// Ändra inte i tasks.
import type { SpriteKind } from './topology'

interface SpriteProps {
  kind: SpriteKind
  /** Mitten av spriten i kartans viewBox. */
  cx: number
  cy: number
  /** 'node' eller 'node off'. */
  className?: string
}

export function Sprite({ kind, cx, cy, className = 'node' }: SpriteProps) {
  return (
    <g className={className} transform={`translate(${cx - 32} ${cy - 32})`} shapeRendering="crispEdges">
      {kind === 'laptop' && (
        <>
          <rect x={8} y={8} width={48} height={32} fill="#9aa4b2" />
          <rect x={14} y={14} width={36} height={20} fill="#0b0f17" />
          <rect x={18} y={18} width={16} height={4} fill="#4ade80" />
          <rect x={18} y={26} width={24} height={4} fill="#3b4a60" />
          <rect x={0} y={40} width={64} height={8} fill="#6b7585" />
          <rect x={24} y={40} width={16} height={4} fill="#9aa4b2" />
        </>
      )}
      {kind === 'cloud' && (
        <>
          <rect x={16} y={16} width={24} height={8} fill="#f6a04d" />
          <rect x={40} y={20} width={8} height={4} fill="#f6a04d" />
          <rect x={8} y={24} width={48} height={8} fill="#f6a04d" />
          <rect x={0} y={32} width={64} height={16} fill="#f6a04d" />
          <rect x={8} y={48} width={48} height={4} fill="#c97a2e" />
          <rect x={20} y={20} width={8} height={4} fill="#ffd2a0" />
        </>
      )}
      {kind === 'router' && (
        <>
          <rect x={12} y={4} width={6} height={28} fill="#6b7585" />
          <rect x={46} y={4} width={6} height={28} fill="#6b7585" />
          <rect x={0} y={32} width={64} height={24} fill="#3b4a60" />
          <rect x={0} y={32} width={64} height={4} fill="#6b7585" />
          <rect x={10} y={44} width={6} height={6} fill="#4ade80" />
          <rect x={22} y={44} width={6} height={6} fill="#4ade80" />
          <rect x={34} y={44} width={6} height={6} fill="#f6a04d" />
        </>
      )}
      {kind === 'pi' && (
        <>
          <rect x={0} y={8} width={64} height={48} fill="#2f7d4a" />
          <rect x={6} y={12} width={44} height={4} fill="#d4a72c" />
          <rect x={18} y={22} width={24} height={24} fill="#1b1f27" />
          <rect x={22} y={26} width={6} height={6} fill="#3b4a60" />
          <rect x={56} y={16} width={8} height={12} fill="#c0c7d1" />
          <rect x={56} y={34} width={8} height={12} fill="#c0c7d1" />
          <rect x={6} y={48} width={4} height={4} fill="#4ade80" />
        </>
      )}
    </g>
  )
}
