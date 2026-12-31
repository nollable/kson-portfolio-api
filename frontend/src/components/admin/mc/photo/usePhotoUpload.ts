import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQueryClient } from '@tanstack/react-query'
import { addPhoto } from '../../../../api/adminMotorcycleMedia'
import type { MotorcycleImage } from '../../../../api/types'
import { PhotoError, toWebp } from '../gallery/toWebp'

interface Progress {
  number: number
  total: number
}

/** Felet i klartext, även när det är webbläsaren som inte klarar bilden. */
export function usePhotoProblem() {
  const { t } = useTranslation('adminMc')
  return (e: unknown) => (e instanceof PhotoError ? t(`gallery.problem.${e.problem}`) : e instanceof Error ? e.message : String(e))
}

/** Laddar upp foton till hojens galleri, därifrån de också går att använda i loggen. */
export function usePhotoUpload(slug: string, onUploaded: (images: MotorcycleImage[]) => void) {
  const { t } = useTranslation('adminMc')
  const queryClient = useQueryClient()
  const problemText = usePhotoProblem()
  const [progress, setProgress] = useState<Progress | null>(null)
  const [errors, setErrors] = useState<string[]>([])

  const upload = async (files: File[]) => {
    const failed: string[] = []
    const added: MotorcycleImage[] = []
    setErrors([])
    // En i taget, så att ordningen blir den man valde och mobilens minne räcker.
    for (const [i, file] of files.entries()) {
      setProgress({ number: i + 1, total: files.length })
      try {
        added.push(await addPhoto(slug, await toWebp(file)))
      } catch (e) {
        failed.push(t('gallery.uploadFailed', { name: file.name, message: problemText(e) }))
      }
    }
    setErrors(failed)
    await queryClient.invalidateQueries()
    setProgress(null)
    if (added.length > 0) onUploaded(added)
  }

  return { upload, progress, errors, clearErrors: () => setErrors([]) }
}
