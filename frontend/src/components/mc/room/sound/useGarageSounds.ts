import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getGarageSounds } from '../../../../api/motorcycles'
import type { SoundClip, SoundPlacement } from '../../../../api/types'
import { startClip } from './clip'

const NONE: SoundClip[] = []

/** Ljuden som är valda i admin. Går de inte att hämta låter garaget som vanligt. */
export function useGarageSounds() {
  const { data } = useQuery({ queryKey: ['garage-sounds'], queryFn: getGarageSounds, retry: false })
  const clips = data ?? NONE
  const sounds = useMemo(() => {
    const at = (placement: SoundPlacement) => clips.filter((clip) => clip.placement === placement)
    return {
      music: at('SPEAKERS'),
      ambience: at('BACKGROUND'),
      credited: clips.filter(({ credit }) => credit),
      /** Ett av ljuden på platsen, om det finns något. Är de flera blir det olika från gång till gång. */
      playEffect: (placement: SoundPlacement) => {
        const choices = at(placement)
        if (choices.length > 0) startClip(choices[Math.floor(Math.random() * choices.length)], { onError: () => {} })
      },
    }
  }, [clips])
  // Effekterna ska höras i samma stund som man klickar, så filerna får ligga redo i webbläsaren.
  useEffect(() => {
    for (const { category, audioUrl } of clips) if (category === 'EFFECT') void fetch(audioUrl).catch(() => {})
  }, [clips])
  return sounds
}
