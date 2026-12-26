import { useRef } from 'react'
import type { Weather } from '../../api/types'
import { useInView } from '../../hooks/useInView'
import { useNow } from '../../hooks/useNow'
import { sceneAt } from '../../site/scene'
import './Scene.css'

/** Himlen bakom figuren: ljuset i Stockholm och vädret, om det är känt. Står still när den inte syns. */
export default function Scene({ weather }: { weather: Weather | null }) {
  const scene = useRef<HTMLDivElement>(null)
  const inView = useInView(scene)
  const { light, sky } = sceneAt(useNow(60_000), weather)
  return (
    <div ref={scene} className={`scene scene-${light}${inView ? '' : ' is-paused'}`} aria-hidden="true">
      {sky.map((name) => <i key={name} className={`scene-${name}`} />)}
    </div>
  )
}
