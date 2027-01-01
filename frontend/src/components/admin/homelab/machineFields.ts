// Formuläret för en maskin: fälten, standardvärden, kontrollen innan något skickas och det som skickas.
import type { AdminMachine, MachineInput, MachineKind, MachineTestResult } from '../../../api/types'

export const DEFAULT_PORT = 61208
export const MAX_MACHINES = 12

export const KINDS: readonly MachineKind[] = ['PI', 'LAPTOP', 'SERVER']

/** Vad en ny laptop får föreslaget, och vad en annan sort har. */
const LAPTOP = { maySleep: true, tempWarn: '80' }
const OTHER = { maySleep: false, tempWarn: '65' }

export interface MachineForm {
  address: string
  /** Text, så att fältet går att tömma. Tomt är standardporten. */
  port: string
  /** Tomt: ingen disk visas. */
  diskMount: string
  /** Tomt: ingen temperatur visas. */
  tempSensor: string
  kind: MachineKind
  displayName: string
  role: string
  roleEn: string
  maySleep: boolean
  visible: boolean
  onMap: boolean
  tempWarn: string
}

/** I den ordning fälten står i formuläret. Det första felet får fokus. */
export const FIELDS = ['address', 'port', 'diskMount', 'tempSensor', 'kind', 'displayName', 'role', 'roleEn', 'maySleep', 'visible', 'onMap', 'tempWarn'] as const
export type Field = (typeof FIELDS)[number]

export const isField = (name: string | null): name is Field => FIELDS.some((field) => field === name)

export const newForm = (): MachineForm => ({
  address: '', port: String(DEFAULT_PORT), diskMount: '', tempSensor: '', kind: 'PI', displayName: '', role: '', roleEn: '',
  maySleep: false, visible: true, onMap: false, tempWarn: OTHER.tempWarn,
})

export const toForm = (m: AdminMachine): MachineForm => ({
  address: m.address, port: String(m.port), diskMount: m.diskMount ?? '', tempSensor: m.tempSensor ?? '', kind: m.kind,
  displayName: m.displayName, role: m.role, roleEn: m.roleEn ?? '', maySleep: m.maySleep, visible: m.visible, onMap: m.onMap,
  tempWarn: String(m.tempWarn),
})

/** En svensk sifferknappsats har komma i stället för punkt. */
export const cleanAddress = (address: string): string => address.trim().replaceAll(',', '.')

export const portNumber = (port: string): number => (port.trim() === '' ? DEFAULT_PORT : Number(port.trim()))

export const toInput = (form: MachineForm, version?: number): MachineInput => ({
  displayName: form.displayName.trim(),
  role: form.role.trim(),
  roleEn: form.roleEn.trim() || null,
  kind: form.kind,
  address: cleanAddress(form.address),
  port: portNumber(form.port),
  diskMount: form.diskMount || null,
  tempSensor: form.tempSensor || null,
  maySleep: form.maySleep,
  visible: form.visible,
  onMap: form.onMap,
  tempWarn: form.tempWarn.trim() === '' ? Number(OTHER.tempWarn) : Number(form.tempWarn.trim()),
  ...(version === undefined ? {} : { version }),
})

const OCTET = '(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)'
const IPV4 = new RegExp(`^${OCTET}(\\.${OCTET}){3}$`)

export type Problem = 'address' | 'port' | 'displayName' | 'tempWarn'

const inRange = (value: number, min: number, max: number) => Number.isInteger(value) && value >= min && value <= max

/** Det som går att se utan att fråga servern. Vilka nät som är tillåtna vet bara den. */
export function addressProblems(form: MachineForm): Partial<Record<'address' | 'port', Problem>> {
  return {
    ...(IPV4.test(cleanAddress(form.address)) ? {} : { address: 'address' as const }),
    ...(inRange(portNumber(form.port), 1024, 65535) ? {} : { port: 'port' as const }),
  }
}

export function problems(form: MachineForm): Partial<Record<Field, Problem>> {
  return {
    ...addressProblems(form),
    ...(form.displayName.trim() ? {} : { displayName: 'displayName' as const }),
    ...(form.tempWarn.trim() === '' || inRange(Number(form.tempWarn.trim()), 40, 100) ? {} : { tempWarn: 'tempWarn' as const }),
  }
}

/**
 * Byter sort. På en ny maskin bockar Laptop i "får vara avstängd" och föreslår 80 grader, och byter man tillbaka
 * försvinner förslaget igen. En sparad maskin ändras aldrig av sorten.
 */
export function withKind(form: MachineForm, kind: MachineKind, isNew: boolean): MachineForm {
  if (!isNew) return { ...form, kind }
  if (kind === 'LAPTOP') return { ...form, kind, ...LAPTOP }
  if (form.kind !== 'LAPTOP') return { ...form, kind }
  return {
    ...form,
    kind,
    maySleep: form.maySleep === LAPTOP.maySleep ? OTHER.maySleep : form.maySleep,
    tempWarn: form.tempWarn === LAPTOP.tempWarn ? OTHER.tempWarn : form.tempWarn,
  }
}

/** Ett prov gäller bara den adress och port det gjordes mot. */
export const testedKey = (form: MachineForm): string => `${cleanAddress(form.address)}:${portNumber(form.port)}`

type Answered = Extract<MachineTestResult, { error: null }>

/** En ny maskin får första givaren och rotdisken förvalda, om inget annat är valt. */
export function withFound(form: MachineForm, found: Answered): MachineForm {
  const disk = found.disks.find((d) => d.mount === '/') ?? found.disks[0]
  return { ...form, diskMount: form.diskMount || (disk?.mount ?? ''), tempSensor: form.tempSensor || (found.sensors[0]?.label ?? '') }
}

export const gigabytes = (bytes: number): number => Math.round(bytes / 1_000_000_000)
