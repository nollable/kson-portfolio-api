export interface Wheelie {
  slug: string
  /** performance.now() när den började. */
  since: number
}

const SECONDS = 1.6
const HIGHEST = 0.7

const progressOf = ({ since }: Wheelie, now: number): number => (now - since) / 1000 / SECONDS

export const isUp = (wheelie: Wheelie | null, now: number): boolean => {
  if (!wheelie) return false
  const progress = progressOf(wheelie, now)
  return progress >= 0 && progress < 1
}

/** Så mycket hojen lutar bakåt, i radianer. */
export const leanOf = (wheelie: Wheelie | null, slug: string, now: number): number =>
  (wheelie?.slug === slug && isUp(wheelie, now) ? Math.sin(progressOf(wheelie, now) * Math.PI) * HIGHEST : 0)
