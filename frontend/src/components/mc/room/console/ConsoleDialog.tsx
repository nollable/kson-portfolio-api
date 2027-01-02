import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trackClick } from '../../../../api/stats'
import { useMediaQuery } from '../../../../hooks/useMediaQuery'
import { CONES, CONSOLE, K_RACE, SNAKE } from '../panel/selection'
import './Console.css'
import { useKRaceRounds } from './useKRaceRounds'

/** Så länge startar konsolen innan menyn visas. */
const BOOT_MS = 1700
/** Byggs av tools/k-race. */
const K_RACE_URL = '/spel/k-race.html'

const GAMES = [
  { target: K_RACE, name: 'console.games.kRace' },
  { target: CONES, name: 'console.games.cones' },
  { target: SNAKE, name: 'console.games.snake' },
] as const

interface ConsoleDialogProps {
  /** Menyn, eller K-race. null: konsolen är avstängd. */
  shown: 'console' | 'k-race' | null
  /** Välj något annat i garaget. De andra två spelen ligger i panelen bredvid rummet. */
  onChoose: (target: string) => void
  onClose: () => void
}

/** Spelkonsolen på tv:n: den startar, visar sina spel och kör K-race. Webbläsaren sköter Esc och håller fokus i rutan. */
export default function ConsoleDialog({ shown, onChoose, onClose }: ConsoleDialogProps) {
  const { t } = useTranslation('mc')
  const { t: common } = useTranslation()
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const dialog = useRef<HTMLDialogElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const game = useRef<HTMLIFrameElement>(null)
  /** Konsolen startar bara en gång varje gång den slås på, inte när man kommer tillbaka från ett spel. */
  const [booted, setBooted] = useState(false)
  const open = shown !== null
  useKRaceRounds(game, shown === 'k-race')

  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (open && !element.open) element.showModal()
    else if (!open && element.open) element.close()
  }, [open])

  useEffect(() => {
    if (!open) return
    trackClick('fun:garage-console')
    const timer = window.setTimeout(() => setBooted(true), still ? 0 : BOOT_MS)
    return () => {
      window.clearTimeout(timer)
      setBooted(false)
    }
  }, [open, still])

  useEffect(() => {
    if (shown === 'k-race') trackClick('fun:garage-k-race')
  }, [shown])

  const inMenu = shown === 'console' && booted
  useEffect(() => {
    if (inMenu) menu.current?.querySelectorAll('button')[0]?.focus()
  }, [inMenu])

  const onKeyDown = (event: KeyboardEvent) => {
    // Sidans egna genvägar ska inte höra tangenterna.
    event.stopPropagation()
    if (!inMenu || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
    event.preventDefault()
    const buttons = [...(menu.current?.querySelectorAll('button') ?? [])]
    const now = buttons.findIndex((button) => button === document.activeElement)
    buttons[(now + (event.key === 'ArrowLeft' ? buttons.length - 1 : 1)) % buttons.length]?.focus()
  }

  return (
    <dialog ref={dialog} className="cf-dialog console" aria-label={t('console.label')} onClose={onClose} onKeyDown={onKeyDown}>
      <div className="cf-dialog-bar">
        {shown === 'k-race'
          ? <button type="button" className="console-back" onClick={() => onChoose(CONSOLE)}>{'\u2190'} {t('console.back')}</button>
          : <span>{t('console.name')}</span>}
        <button type="button" className="cf-dialog-close" aria-label={common('common.close')} onClick={() => dialog.current?.close()}>
          {'\u2715'}
        </button>
      </div>
      {shown === 'console' && !booted && (
        <div className="console-boot" role="status">
          <i aria-hidden="true" />
          <span>{t('console.name')}</span>
        </div>
      )}
      {inMenu && (
        <div className="console-menu" ref={menu}>
          <h2>{t('console.choose')}</h2>
          <div>
            {GAMES.map(({ target, name }) => (
              <button key={target} type="button" data-target={target} onClick={() => onChoose(target)}>
                <img src={`/sprites/konsol/${target}.png`} alt="" width={480} height={270} />
                <strong>{t(`${name}.title`)}</strong>
                <span>{t(`${name}.text`)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {shown === 'k-race' && (
        <iframe ref={game} className="console-game" src={K_RACE_URL} title={t('console.games.kRace.title')} allow="autoplay; gamepad; fullscreen"
          onLoad={() => game.current?.contentWindow?.focus()} />
      )}
    </dialog>
  )
}
