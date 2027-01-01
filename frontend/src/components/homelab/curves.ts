// Matematiken för kurvorna: ett glapp (null) bryter linjen i stället för att bli noll.

export const CHART_WIDTH = 240
export const CHART_HEIGHT = 46

const x = (index: number, count: number) => (count > 1 ? (index / (count - 1)) * CHART_WIDTH : CHART_WIDTH)
const y = (value: number) => CHART_HEIGHT - 2 - Math.max(0, Math.min(100, value)) * 0.42
const point = (index: number, count: number, value: number) => `${x(index, count).toFixed(1)} ${y(value).toFixed(1)}`

/** Sammanhängande värden, som index i serien. */
export function runs(values: (number | null)[]): number[][] {
  const found: number[][] = []
  values.forEach((value, i) => {
    if (value === null) return
    const last = found.at(-1)
    if (last && last.at(-1) === i - 1) last.push(i)
    else found.push([i])
  })
  return found
}

/** Linjen och ytan under den. Ett ensamt värde blir en punkt (ritas med runda ändar). */
export function chartPaths(values: (number | null)[]): { line: string; area: string } {
  const n = values.length
  const parts = runs(values).map((run) => {
    const points = run.map((i) => point(i, n, values[i] as number))
    const line = points.length === 1 ? `M${points[0]}h0` : `M${points.join('L')}`
    const area = points.length === 1
      ? ''
      : `${line}L${x(run[run.length - 1], n).toFixed(1)} ${CHART_HEIGHT}L${x(run[0], n).toFixed(1)} ${CHART_HEIGHT}Z`
    return { line, area }
  })
  return { line: parts.map((p) => p.line).join(''), area: parts.map((p) => p.area).join('') }
}

/** Punkten närmast ett läge i diagrammet, där 0 är vänsterkanten och 1 högerkanten. */
export function indexAt(position: number, count: number): number {
  return Math.max(0, Math.min(count - 1, Math.round(position * (count - 1))))
}
