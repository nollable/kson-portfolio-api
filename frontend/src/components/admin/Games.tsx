import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { getGameStats } from '../../api/stats'
import type { GameRound, GameTotals } from '../../api/types'
import AdminError from './AdminError'
import CountCard from './CountCard'
import './Games.css'
import { raceBikeName, trackName } from './gameNames'
import { clock, percent, placeOf, ratio, relativeTime, type TitleOf } from './statsView'

interface GamesProps {
  days: number
  /** Hojarna i garaget. K-race har egna hojar. */
  bikeOf: TitleOf
  now: number
}

/** Hur mycket spelen spelas: spelare, rundor och tid per spel, och vad folk väljer i K-race. */
export default function Games({ days, bikeOf, now }: GamesProps) {
  const { t } = useTranslation('admin')
  const { data, error } = useQuery({
    queryKey: ['admin-stats-games', days],
    queryFn: () => getGameStats(days),
    retry: false,
    refetchInterval: 60_000,
  })
  if (error) return <AdminError error={error} what={t('errors.what.stats')} />
  if (!data) return <p className="muted">{t('stats.loading')}</p>
  if (data.games.length === 0) return <p className="admin-card muted">{t('stats.games.none')}</p>
  return (
    <>
      <div className="games-totals">
        {data.games.map((game) => <Game key={game.game} game={game} />)}
      </div>
      <div className="st-feed-grid">
        <section className="admin-card">
          <h2>{t('stats.games.recent')}</h2>
          <ol className="st-feed">
            {data.recent.map((round) => <Round key={round.id} round={round} bikeOf={bikeOf} now={now} />)}
          </ol>
        </section>
        <div className="st-side">
          <CountCard title={t('stats.games.tracks')} counts={data.tracks} label={trackName} empty={t('stats.noData')} />
          <CountCard title={t('stats.games.bikes')} counts={data.bikes} label={raceBikeName} empty={t('stats.noData')} limit={9} />
        </div>
      </div>
      <p className="muted games-hint">{t('stats.games.hint')}</p>
    </>
  )
}

function Game({ game: { game, players, rounds, finished, seconds } }: { game: GameTotals }) {
  const { t } = useTranslation('admin')
  const length = useLength()
  const facts = [
    [t('stats.games.players'), players],
    [t('stats.games.rounds'), rounds],
    [t('stats.games.finished'), percent(ratio(finished, rounds))],
    [t('stats.games.perRound'), length(seconds / rounds)],
  ]
  return (
    <section className="admin-card">
      <h2>{t(`stats.games.name.${game}`)}</h2>
      <p className="games-time"><strong>{length(seconds)}</strong> {t('stats.games.played')}</p>
      <dl className="games-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Round({ round, bikeOf, now }: { round: GameRound; bikeOf: TitleOf; now: number }) {
  const { t } = useTranslation('admin')
  const length = useLength()
  const { game, track, bike, seconds, finished, startedAt, device } = round
  const choices = [track && trackName(track), bike && (game === 'k-race' ? raceBikeName : bikeOf)(bike)].filter(Boolean)
  return (
    <li className="st-visit">
      <div className="st-visit-head">
        <strong>{[t(`stats.games.name.${game}`), ...choices].join(' · ')}</strong>
        <span className="muted" title={clock(startedAt)}>{relativeTime(startedAt, now)}</span>
      </div>
      <div className="st-visit-meta muted">
        {t(finished ? 'stats.games.done' : 'stats.games.quit', { time: length(seconds) })} · {placeOf(round)} · {device}
      </div>
    </li>
  )
}

/** "42 s", "3 min 5 s" eller "2 h 10 min". */
function useLength(): (seconds: number) => string {
  const { t } = useTranslation('admin')
  return (exact) => {
    const seconds = Math.round(exact)
    if (seconds < 60) return t('stats.games.seconds', { s: seconds })
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return t('stats.games.minutes', { m: minutes, s: seconds % 60 })
    return t('stats.games.hours', { h: Math.floor(minutes / 60), m: minutes % 60 })
  }
}
