import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listAdminMachines } from '../../api/adminMachines'
import { mapName } from '../map/topology'
import { MACHINES_KEY } from './homelab/paths'
import type { TitleOf } from './statsView'

/** Maskinens namn i statistiken, även för de dolda (sidan är bara för admin). En borttagen maskin visas med sitt id. */
export function useMachineNames(): TitleOf {
  const { data } = useQuery({ queryKey: MACHINES_KEY, queryFn: listAdminMachines, retry: false })
  return useCallback(
    (id: string) => {
      const machine = data?.find((m) => m.id === id)
      return machine ? mapName(machine.id, machine.displayName) : id
    },
    [data],
  )
}
