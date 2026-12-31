import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

interface PlayButtonProps {
  playing: boolean
  onPlay: () => void
  onStop: () => void
  /** Texten när det är tyst. */
  children: ReactNode
  /** Den viktigaste knappen på raden. */
  primary?: boolean
  disabled?: boolean
  /** Vad det är som spelas, för skärmläsare när texten är kort. */
  what?: string
}

/** Spelar upp något. Medan det låter är knappen röd och stoppar det. */
export default function PlayButton({ playing, onPlay, onStop, children, primary, disabled, what }: PlayButtonProps) {
  const { t } = useTranslation('adminMc')
  return (
    <button type="button" className={playing ? 'ap-btn play stop' : primary ? 'ap-btn play primary' : 'ap-btn play'} disabled={disabled}
      aria-label={what && `${playing ? t('edit.stop') : t('edit.listen')}: ${what}`} onClick={playing ? onStop : onPlay}>
      <span aria-hidden="true">{playing ? '■' : '▶'}</span>{' '}{playing ? t('edit.stop') : children}
    </button>
  )
}
