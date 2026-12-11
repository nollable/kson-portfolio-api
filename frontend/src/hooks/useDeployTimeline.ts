// Given fil (fas 3): deploy-tidslinjens data och uppspelning. Ändra inte i tasks.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getDeploys } from '../api/client'
import { rocketStyle, toTimeline } from '../components/deploys/deploys'
import type { TimelineDeploy } from '../components/deploys/deploys'

/** Raketen flyger i 2,6 s (index.css), plus lite marginal. En kraschad raket skakar i 0,6 s. */
const LAUNCH_MS = 2800
const SHAKE_MS = 700

/** En pågående uppspelning. run ändras varje gång, så att animationen startar om även för samma deploy. */
export interface Launch {
  index: number
  run: number
  ok: boolean
  shortSha: string
  ago: string
  style: CSSProperties
}

export interface DeployTimelineState {
  deploys: TimelineDeploy[]
  /** Vald deploy, null när det inte finns några. */
  current: TimelineDeploy | null
  selected: number
  /** "8 / 8" */
  pos: string
  atFirst: boolean
  atLast: boolean
  launch: Launch | null
  /** Text under rubriken, t.ex. "Från GitHub Actions · klicka eller stega för att spela upp". */
  note: string
  /** Visas i stället för tidslinjen när det inte finns något att visa. */
  emptyText: string
  select: (index: number) => void
  prev: () => void
  next: () => void
  replay: () => void
}

export function useDeployTimeline(): DeployTimelineState {
  // retry: 1 så att "Kunde inte nå GitHub just nu." syns efter ungefär en sekund i stället för sju.
  const { data, isPending } = useQuery({ queryKey: ['deploys'], queryFn: getDeploys, refetchInterval: 5 * 60_000, retry: 1 })

  // "5 d sedan" ska åldras utan att sidan laddas om, därför en egen klocka som tickar varje minut.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000)
    return () => window.clearInterval(id)
  }, [])

  const deploys = useMemo(() => toTimeline(data, now), [data, now])
  const count = deploys.length

  // null = den nyaste. Då följer valet med när en ny deploy dyker upp.
  const [chosen, setChosen] = useState<number | null>(null)
  const selected = count === 0 ? -1 : Math.min(chosen ?? count - 1, count - 1)

  const [launch, setLaunch] = useState<Launch | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const runs = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const play = (index: number) => {
    const d = deploys[index]
    if (!d) return
    window.clearTimeout(timer.current)
    setChosen(index)
    runs.current += 1
    setLaunch({ index, run: runs.current, ok: d.ok, shortSha: d.shortSha, ago: d.ago, style: rocketStyle(index, count) })
    timer.current = window.setTimeout(() => setLaunch(null), d.ok ? LAUNCH_MS : SHAKE_MS)
  }

  const stale = data?.stale ? ' · visar senast kända' : ''
  return {
    deploys,
    current: selected >= 0 ? deploys[selected] : null,
    selected,
    pos: `${selected + 1} / ${count}`,
    atFirst: selected <= 0,
    atLast: selected >= count - 1,
    launch,
    note: `Från GitHub Actions · klicka eller stega för att spela upp${stale}`,
    emptyText: isPending ? 'Hämtar deployer från GitHub...' : data?.available ? 'Inga deployer än.' : 'Kunde inte nå GitHub just nu.',
    select: play,
    prev: () => play(selected - 1),
    next: () => play(selected + 1),
    replay: () => play(selected),
  }
}
