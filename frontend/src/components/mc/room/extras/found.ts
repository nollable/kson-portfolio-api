const KEY = 'kson:garage-extras'

/** 1 är katten, 2 är konen och 3 är bakhjulet. */
export type Secret = 1 | 2 | 3

export interface Progress {
  found: readonly Secret[]
  /** Om alla är hittade. Det gäller även om det senare blir en ledig plats, och med den en hemlighet till. */
  done: boolean
}

const NOTHING: Progress = { found: [], done: false }

/** Konen står på en ledig plats. Utan en sådan räcker de andra två. */
const needed = (hasFreeSpot: boolean): Secret[] => (hasFreeSpot ? [1, 2, 3] : [1, 3])

export const totalOf = ({ found }: Progress, hasFreeSpot: boolean): number => new Set([...needed(hasFreeSpot), ...found]).size

/** Samma objekt när hemligheten redan är hittad. */
export function withFound(before: Progress, secret: Secret, hasFreeSpot: boolean): Progress {
  if (before.found.includes(secret)) return before
  const found = [...before.found, secret]
  return { found, done: before.done || needed(hasFreeSpot).every((each) => found.includes(each)) }
}

const isSecret = (value: unknown): value is Secret => value === 1 || value === 2 || value === 3

export function savedProgress(): Progress {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (typeof saved !== 'object' || saved === null) return NOTHING
    const found = 'found' in saved && Array.isArray(saved.found) ? [...new Set(saved.found.filter(isSecret))] : []
    return { found, done: 'done' in saved && saved.done === true }
  } catch {
    return NOTHING
  }
}

export function saveProgress(progress: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(progress))
  } catch {
    // Då gäller det tills sidan stängs.
  }
}
