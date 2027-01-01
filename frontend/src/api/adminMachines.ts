import { adminRequest, json } from './admin'
import type { AdminMachine, MachineInput, MachineOrder, MachineTestInput, MachineTestResult } from './types'

const PATH = '/api/admin/machines'
const machinePath = (id: string) => `${PATH}/${encodeURIComponent(id)}`

/** Alla maskiner i ordning, även de dolda. */
export const listAdminMachines = () => adminRequest<AdminMachine[]>(PATH)

export const getAdminMachine = (id: string) => adminRequest<AdminMachine>(machinePath(id))

export const createMachine = (input: MachineInput) => adminRequest<AdminMachine>(PATH, json('POST', input))

/** input.version måste vara versionen du läste, annars blir det 409. */
export const updateMachine = (id: string, input: MachineInput) => adminRequest<AdminMachine>(machinePath(id), json('PUT', input))

export const deleteMachine = (id: string) => adminRequest<void>(machinePath(id), { method: 'DELETE' })

export const orderMachines = (order: MachineOrder) => adminRequest<void>(`${PATH}/order`, json('PUT', order))

/** Ringer adressen utan att spara något. */
export const testMachine = (input: MachineTestInput) => adminRequest<MachineTestResult>(`${PATH}/test`, json('POST', input))
