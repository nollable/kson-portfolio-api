const RIDER = 'kson:cones-bike'
const RECORDS = 'kson:cones-records'

/** Flest koner per hoj. */
export type Records = Readonly<Record<string, number>>

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Då gäller valet och rekorden tills sidan stängs.
  }
}

export const savedRider = (): string | null => read(RIDER)
export const saveRider = (slug: string): void => write(RIDER, slug)

export function savedRecords(): Records {
  try {
    const saved: unknown = JSON.parse(read(RECORDS) ?? '{}')
    if (typeof saved !== 'object' || saved === null) return {}
    return Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, number] => Number.isInteger(entry[1])))
  } catch {
    return {}
  }
}
export const saveRecords = (records: Records): void => write(RECORDS, JSON.stringify(records))
