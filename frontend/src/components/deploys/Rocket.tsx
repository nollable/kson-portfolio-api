// Given fil (fas 3): pixelraketen i deploy-tidslinjen. Ändra inte i tasks.
import type { RocketColors } from './deploys'

interface RocketProps {
  colors: RocketColors
  /** Stor raket med låga (den som lyfter). Annars den lilla i tidslinjen. */
  big?: boolean
  className?: string
}

export default function Rocket({ colors, big = false, className }: RocketProps) {
  return (
    <svg
      className={className}
      width={big ? 48 : 24}
      height={big ? 96 : 48}
      viewBox="0 0 48 96"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x={20} y={0} width={8} height={8} fill={colors.body} />
      <rect x={16} y={8} width={16} height={8} fill={colors.body} />
      <rect x={12} y={16} width={24} height={40} fill={colors.body} />
      <rect x={18} y={24} width={12} height={12} fill={colors.window} />
      <rect x={4} y={44} width={8} height={16} fill={colors.fin} />
      <rect x={36} y={44} width={8} height={16} fill={colors.fin} />
      <rect x={16} y={56} width={16} height={6} fill="#6b7585" />
      {big && (
        <g className="flame">
          <rect x={16} y={62} width={16} height={10} fill="#f6a04d" />
          <rect x={20} y={72} width={8} height={10} fill="#fde047" />
        </g>
      )}
    </svg>
  )
}
