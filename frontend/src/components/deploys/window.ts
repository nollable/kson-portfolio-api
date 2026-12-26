/** Minsta bredd på en raket med etikett, och mellanrummet mellan dem. Samma värden som .deploys-grid i index.css. */
const COLUMN = 48
const GAP = 4

/**
 * Vilka deployer som ryms på bredden: ett fönster runt den valda, från from till (men inte med) to.
 * Bredden 0 betyder att den inte är uppmätt än, då visas alla.
 */
export function visibleRange(width: number, selected: number, count: number): { from: number; to: number } {
  const fits = width > 0 ? Math.max(1, Math.floor((width + GAP) / (COLUMN + GAP))) : count
  const size = Math.min(fits, count)
  const from = Math.max(0, Math.min(selected - Math.floor(size / 2), count - size))
  return { from, to: from + size }
}
