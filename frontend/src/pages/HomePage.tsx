import ProjectsSection from '../components/home/ProjectsSection'
import Hero from '../components/home/Hero'
import About from '../components/home/About'
import HomelabSection from '../components/homelab/HomelabSection'
import { useHomelab } from '../hooks/useHomelab'
import type { Simulation } from '../components/map/topology'
import { useState } from 'react'
import { deriveMap } from '../components/map/topology'
import NetworkMap from '../components/map/NetworkMap'
import MapControls from '../components/map/MapControls'
import OverclockFx from '../components/fx/OverclockFx'
import RobotArm from '../components/fx/RobotArm'
import DefendGame from '../components/fx/DefendGame'
import { useKonami, useTimedFlag, ROBOT_MS } from '../fx/konami'
import { useOverclock, applyOverclock } from '../fx/overclock'
import { useDefendGame } from '../fx/game'

export default function HomePage() {
  const { data, isPending, error } = useHomelab()
  const [sim, setSim] = useState<Simulation>({})
  const toggle = (id: string) => setSim((s) => ({ ...s, [id]: !s[id] }))
  const oc = useOverclock()
  const summary = applyOverclock(data, oc.phase)
  const map = deriveMap(summary, sim)
  const [robot, showRobot] = useTimedFlag(ROBOT_MS)
  useKonami(showRobot)
  const { game, start, hit, close } = useDefendGame()

  return (
    <div className="container">
      <Hero />
      <div className="section">
        <section className={oc.phase === 'hot' ? 'map-card oc-hot' : 'map-card'} aria-labelledby="karta">
          <h2 id="karta">Så når du den här sidan</h2>
          <NetworkMap map={map}>
            <OverclockFx phase={oc.phase} />
            {robot && <RobotArm />}
            <DefendGame game={game} onHit={hit} onRestart={start} onClose={close} />
          </NetworkMap>
          <MapControls 
            sim={sim} 
            onToggle={toggle} 
            overclocking={oc.phase !== 'idle'}
            overclockDisabled={!map.siteUp || oc.phase !== 'idle'}
            onOverclock={oc.start}
            playing={game.on}
            onPlay={start}
          />
        </section>
      </div>
      <ProjectsSection />
      <HomelabSection summary={summary} isPending={isPending} error={error} sim={sim} />
      <About />
    </div>
  )
}
