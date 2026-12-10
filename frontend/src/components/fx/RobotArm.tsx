
export default function RobotArm() {
  return (
    <svg className="robot-layer" viewBox="0 0 1100 360" aria-hidden="true">
      <rect className="robot-pkt-cable" x={492} y={172} width={16} height={16} fill="#4ade80" />
      <rect className="robot-pkt-dropped" x={608} y={140} width={16} height={16} fill="#4ade80" />
      <rect x={536} y={328} width={48} height={24} fill="#f6a04d" />
      <rect x={528} y={348} width={64} height={8} fill="#6b7585" />
      <rect x={544} y={334} width={8} height={8} fill="#0b0f17" />
      <g className="robot-shoulder">
        <rect x={553} y={220} width={14} height={100} fill="#f6a04d" />
        <g className="robot-elbow">
          <rect x={554} y={130} width={12} height={90} fill="#f6a04d" />
          <rect x={550} y={214} width={20} height={14} fill="#3b4a60" />
          <rect x={548} y={122} width={6} height={14} fill="#9aa4b2" />
          <rect x={566} y={122} width={6} height={14} fill="#9aa4b2" />
          <rect className="robot-pkt-held" x={552} y={114} width={16} height={16} fill="#4ade80" />
        </g>
      </g>
      <rect x={550} y={312} width={20} height={16} fill="#3b4a60" />
      <text className="lbl robot-hello" x={560} y={40} textAnchor="middle">HEJ FRÅN EN GAMMAL ROBOTPROGRAMMERARE</text>
    </svg>
  )
}
