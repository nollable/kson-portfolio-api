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

export default function HomePage() {
  const { data, isPending, error } = useHomelab()
  const [sim, setSim] = useState<Simulation>({})
  const toggle = (id: string) => setSim((s) => ({ ...s, [id]: !s[id] }))
  const map = deriveMap(data, sim)

  return (
    <div className="container">
      <Hero />
      <div className="section">
        <section className="map-card" aria-labelledby="karta">
          <h2 id="karta">Så når du den här sidan</h2>
          <NetworkMap map={map} />
          <MapControls sim={sim} onToggle={toggle} />
        </section>
      </div>
      <ProjectsSection />
      <HomelabSection summary={data} isPending={isPending} error={error} sim={sim} />
      <About />
    </div>
  )
}
