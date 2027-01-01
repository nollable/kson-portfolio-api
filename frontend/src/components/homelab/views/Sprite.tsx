import type { MachineKind } from '../../../api/types'

export type SpriteMood = 'calm' | 'warm' | 'hot' | 'resting' | 'offline'

type Pixel = [x: number, y: number, width: number, height: number, fill: string]

const SMOKE: Pixel[] = [[8, 0, 1, 3, 'var(--warn)'], [12, 1, 1, 2, 'var(--warn)'], [16, 0, 1, 3, 'var(--warn)']]
const FIRE: Pixel[] = [
  [7, 0, 2, 2, 'var(--danger)'], [8, 2, 1, 2, 'var(--warn)'], [11, 0, 2, 3, 'var(--danger)'], [12, 3, 1, 1, 'var(--warn)'],
  [15, 0, 2, 2, 'var(--danger)'], [16, 2, 1, 2, 'var(--warn)'],
]
const ZZZ: Pixel[] = [
  [17, 0, 4, 1, 'var(--lan)'], [19, 1, 1, 1, 'var(--lan)'], [18, 2, 1, 1, 'var(--lan)'], [17, 3, 4, 1, 'var(--lan)'],
]

/** Var ögonen sitter på varje sorts maskin, vänster öga. Höger öga sitter dx bort. */
const EYES: Record<MachineKind, { x: number; y: number; dx: number }> = {
  PI: { x: 10, y: 11, dx: 5 },
  LAPTOP: { x: 8, y: 8, dx: 6 },
  SERVER: { x: 9, y: 13, dx: 4 },
}

function body(kind: MachineKind, dim: boolean, light: string): Pixel[] {
  if (kind === 'PI') {
    return [
      [3, 5, 18, 13, dim ? '#4b5568' : '#2f9e5f'], [4, 6, 16, 1, light], [8, 9, 10, 5, '#0b1030'],
      [19, 8, 3, 3, '#c9cde8'], [19, 13, 3, 3, '#c9cde8'], [5, 15, 2, 1, '#f5e0a3'],
    ]
  }
  if (kind === 'LAPTOP') {
    return [[4, 4, 16, 11, '#5b5f8f'], [5, 5, 14, 9, '#0b1030'], [2, 15, 20, 3, '#8186b8'], [10, 15, 4, 1, '#5b5f8f']]
  }
  return [[6, 3, 12, 16, '#5b5f8f'], [7, 5, 10, 2, '#0b1030'], [7, 8, 10, 2, '#0b1030'], [15, 5, 1, 1, light], [15, 8, 1, 1, light], [7, 12, 10, 4, '#0b1030']]
}

/** Öppna ögon när den är igång, streck när den sover och kryss när den inte svarar. */
function eyes(kind: MachineKind, mood: SpriteMood, light: string): Pixel[] {
  const { x, y, dx } = EYES[kind]
  return [x, x + dx].flatMap((eye): Pixel[] => {
    if (mood === 'resting') return [[eye - 1, y + 1, 3, 1, '#a5a8cc']]
    if (mood === 'offline') {
      return [[-1, 0], [1, 0], [0, 1], [-1, 2], [1, 2]].map(([a, b]): Pixel => [eye + a, y + b, 1, 1, 'var(--danger)'])
    }
    return [[eye, y, 1, kind === 'LAPTOP' ? 3 : 2, light]]
  })
}

/** En maskin i pixlar, en figur per sort. */
export default function Sprite({ kind, mood }: { kind: MachineKind; mood: SpriteMood }) {
  const dim = mood === 'resting' || mood === 'offline'
  const light = dim ? 'var(--muted)' : 'var(--ok)'
  const pixels = [
    ...(mood === 'warm' ? SMOKE : mood === 'hot' ? FIRE : []),
    ...body(kind, dim, light),
    ...eyes(kind, mood, light),
    ...(mood === 'resting' ? ZZZ : []),
  ]
  return (
    <svg viewBox="0 0 24 20" shapeRendering="crispEdges" aria-hidden="true">
      {pixels.map(([x, y, width, height, fill], i) => <rect key={i} x={x} y={y} width={width} height={height} fill={fill} />)}
    </svg>
  )
}
