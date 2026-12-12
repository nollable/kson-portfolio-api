// Given fil (fas 5): ladda upp och ta bort CV:t i admin. Ändra inte i tasks.
import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getCvStatus } from '../../api/client'
import { deleteCv, uploadCv } from '../../api/admin'

const MAX_BYTES = 5 * 1024 * 1024

export function useCvAdmin() {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const status = useQuery({ queryKey: ['cv-status'], queryFn: getCvStatus, retry: false })

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['cv-status'] })
  const upload = useMutation({
    mutationFn: uploadCv,
    onSuccess: () => setError(null),
    onError: (e: Error) => setError(e.message),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: deleteCv,
    onSuccess: () => setError(null),
    onError: (e: Error) => setError(e.message),
    onSettled: refresh,
  })

  /** Till onChange på <input type="file">. Kollar storlek och typ innan något skickas. */
  const onFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // så att samma fil kan väljas igen
    if (!file) return
    if (file.size > MAX_BYTES) setError('CV:t är större än 5 MB.')
    else if (file.type && file.type !== 'application/pdf') setError('Bara PDF-filer.')
    else upload.mutate(file)
  }

  const updatedAt = status.data?.updatedAt
  return {
    available: status.data?.available ?? false,
    /** T.ex. "Uppladdat 2026-12-12", eller "Inget CV uppladdat". */
    statusText: updatedAt
      ? `Uppladdat ${new Date(updatedAt).toLocaleDateString('sv-SE')}`
      : 'Inget CV uppladdat',
    busy: upload.isPending || remove.isPending,
    error,
    onFile,
    remove: () => remove.mutate(),
  }
}
