// Given fil (gaugeMath.ts): matematiken för halvcirkel-mätarna. Ändra inte i tasks.

/** Längden på bågen i Gauge-SVG:n (radie 40, halvcirkel = pi * 40). */
export const GAUGE_ARC_LENGTH = 125.7

/** Bågen som både bakgrund och värde ritas med, i viewBox "0 0 96 56". */
export const GAUGE_PATH = 'M 8 48 A 40 40 0 0 1 88 48'

/** Temperatur räknas som procent av den här gränsen (Pi:ar strypes runt 85 °C). */
export const TEMP_MAX_C = 85

/** Grönt under 60 %, orange under 80 %, annars rött. */
export function gaugeColor(percent: number): string {
  if (percent < 60) return 'var(--accent)'
  if (percent < 80) return 'var(--warn)'
  return 'var(--danger)'
}

/** Värde för stroke-dasharray. null eller offline ger en tom båge. */
export function gaugeDash(percent: number | null): string {
  const p = percent == null ? 0 : Math.max(0, Math.min(100, percent))
  return `${((p / 100) * GAUGE_ARC_LENGTH).toFixed(1)} 200`
}

export function tempToPercent(tempC: number | null): number | null {
  return tempC == null ? null : (tempC / TEMP_MAX_C) * 100
}
