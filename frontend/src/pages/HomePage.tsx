import ProjectsSection from '../components/home/ProjectsSection'
import Hero from '../components/home/Hero'
import About from '../components/home/About'
import HomelabSection from '../components/homelab/HomelabSection'
import { useHomelab } from '../hooks/useHomelab'
import type { Simulation } from '../components/map/topology'
import { Fragment, type ReactNode, useEffect, useState } from 'react'
import type { SectionId } from '../api/types'
import { deriveMap, mapName, simulationTargets } from '../components/map/topology'
import NetworkMap from '../components/map/NetworkMap'
import MapControls from '../components/map/MapControls'
import OverclockFx from '../components/fx/OverclockFx'
import RobotArm from '../components/fx/RobotArm'
import DefendGame from '../components/fx/DefendGame'
import { useKonami, useTimedFlag, ROBOT_MS } from '../fx/konami'
import { useOverclock, applyOverclock, OVERCLOCK_TARGET } from '../fx/overclock'
import { useDefendGame } from '../fx/game'
import { usePageView, useSectionViews } from '../hooks/useTracking'
import { useTranslation } from 'react-i18next'
import { useRobots, useSections } from '../site/sections'

const TRACKED_SECTIONS = ['karta', 'projekt', 'homelab', 'om', 'kontakt'] as const

export default function HomePage() {
  const { t } = useTranslation()
  const sections = useSections()
  usePageView('page:home')
  useSectionViews(TRACKED_SECTIONS)
  const { data, isPending, error, errorUpdateCount } = useHomelab(sections.includes('karta') || sections.includes('homelab'))
  const [sim, setSim] = useState<Simulation>({})
  const toggle = (id: string) => setSim((s) => ({ ...s, [id]: !s[id] }))
  const oc = useOverclock()
  const summary = applyOverclock(data, oc.phase)
  const map = deriveMap(summary, sim)
  const [robot, showRobot] = useTimedFlag(ROBOT_MS)
  useKonami(showRobot, useRobots())
  const { game, start, hit, close } = useDefendGame()
  // Drar man ur Pi 5:an (eller routern) mitt i en överklockning slocknar den direkt.
  const target = summary?.nodes.find((n) => n.id === OVERCLOCK_TARGET)
  const pi5Down = !target?.online || !!sim.router || !!sim[OVERCLOCK_TARGET]
  useEffect(() => {
    if (pi5Down && oc.phase !== 'idle') oc.stop()
  }, [pi5Down, oc])
  // Utan router kommer ingen DDoS fram: drar man ur den mitt i spelet tar spelet slut.
  useEffect(() => {
    if (sim.router && (game.on || game.over)) close()
  }, [sim.router, game.on, game.over, close])

  const content: Record<SectionId, ReactNode> = {
    hero: <Hero />,
    karta: (
      <div className="section">
        <section className={oc.phase === 'hot' ? 'map-card oc-hot' : 'map-card'} aria-labelledby="karta">
          <h2 id="karta">{t('map.heading')}</h2>
          <NetworkMap map={map}>
            <OverclockFx phase={oc.phase} />
            {robot && <RobotArm />}
            <DefendGame game={game} onHit={hit} onRestart={start} onClose={close} />
          </NetworkMap>
          <MapControls
            // Har en hämtning gett upp hålls ingen plats, inte heller medan den provas igen var 30:e sekund.
            pending={map.machineCount === null && errorUpdateCount === 0}
            targets={simulationTargets(map)}
            overclockName={target ? mapName(target.id, target.displayName) : null}
            sim={sim}
            onToggle={toggle}
            overclocking={oc.phase !== 'idle'}
            overclockDisabled={pi5Down || oc.phase !== 'idle'}
            onOverclock={oc.start}
            playing={game.on}
            playDisabled={!!sim.router}
            onPlay={start}
          />
        </section>
      </div>
    ),
    projekt: <ProjectsSection />,
    homelab: <HomelabSection summary={summary} isPending={isPending} error={error} sim={sim} />,
    om: <About />,
  }

  return (
    <div className="container home">
      {sections.map((id) => <Fragment key={id}>{content[id]}</Fragment>)}
    </div>
  )
}
