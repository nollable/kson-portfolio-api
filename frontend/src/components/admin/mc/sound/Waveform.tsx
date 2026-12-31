import { type KeyboardEvent, type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { peaks } from './analyse'
import { type Marker, placed } from './soundForm'
import { useSeconds } from './useSeconds'

/** Ett stycke som redan är markerat, med sitt namn. */
export interface Region { key: string; label: string; from: number; to: number }

interface WaveformProps<Key extends string> {
  file: AudioBuffer
  /** I ordning. Det mellan de två sista är det som används. */
  markers: Marker<Key>[]
  onMove: (key: Key, seconds: number) => void
  labels: Record<Key, string>
  /** Med den går det att dra direkt i bilden för att markera en bit. */
  onSelect?: (from: number, to: number) => void
  /** Var i filen det låter just nu. */
  position?: () => number | null
  /** Alla stycken i filen, även det som markeras nu. */
  regions?: Region[]
  /** När man klickar på namnet på ett stycke. */
  onPick?: (key: string) => void
  /** Färgen på det som markeras nu, samma som nyckeln på stycket. */
  tone?: string
}

const HEIGHT = 96
const BARS = 480
const MAX_ZOOM = 64
/** Kortare än så är ett klick och inte en markering. */
const MIN_DRAG_PX = 4
const STEPS: Partial<Record<string, number>> = { ArrowLeft: -0.01, ArrowRight: 0.01, PageDown: -0.5, PageUp: 0.5 }

/** Ljudet som en bild, med markörer att dra i. Piltangenterna flyttar en hundradel, med skift en tiondel. */
export default function Waveform<Key extends string>({ file, markers, onMove, labels, onSelect, position, regions = [], onPick, tone }: WaveformProps<Key>) {
  const { t } = useTranslation('adminMc')
  const text = useSeconds()
  const canvas = useRef<HTMLCanvasElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const selecting = useRef<{ x: number; seconds: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  /** Början av det som syns när man har zoomat in. */
  const [scrolled, setScrolled] = useState(0)
  /** Markören som användes senast. Den hamnar i mitten när man zoomar, och syns alltid. */
  const [active, setActive] = useState<Key | null>(null)
  const { duration } = file

  const seen = duration / zoom
  const [from, to] = markers.slice(-2)
  const activeAt = markers.find(({ key }) => key === active)?.value
  const wanted = activeAt === undefined ? scrolled : Math.min(activeAt, Math.max(scrolled, activeAt - seen))
  const left = Math.max(0, Math.min(duration - seen, wanted))
  const percent = (seconds: number) => ((seconds - left) / seen) * 100
  const inside = (seconds: number) => Math.min(100, Math.max(0, percent(seconds)))

  const heights = useMemo(() => {
    const samples = file.getChannelData(0)
    return peaks(samples.subarray(Math.floor((left / duration) * samples.length), Math.ceil(((left + seen) / duration) * samples.length)), BARS)
  }, [file, duration, left, seen])
  const loudest = useMemo(() => peaks(file.getChannelData(0), 1)[0] || 1, [file])

  useEffect(() => {
    const element = canvas.current
    const paint = element?.getContext?.('2d')
    if (!element || !paint) return
    paint.clearRect(0, 0, BARS, HEIGHT)
    paint.fillStyle = getComputedStyle(element).color
    heights.forEach((height, x) => {
      const size = Math.max(1, (height / loudest) * (HEIGHT - 4))
      paint.fillRect(x, (HEIGHT - size) / 2, 1, size)
    })
  }, [heights, loudest])

  useEffect(() => {
    if (!position) return
    let frame = requestAnimationFrame(function draw() {
      const at = position()
      const place = at === null ? -1 : (at - left) / seen
      if (head.current) {
        head.current.hidden = place < 0 || place > 1
        head.current.style.left = `${place * 100}%`
      }
      frame = requestAnimationFrame(draw)
    })
    return () => cancelAnimationFrame(frame)
  }, [position, left, seen])

  const changeZoom = (next: number) => {
    const middle = activeAt ?? (from.value + to.value) / 2
    setZoom(next)
    setScrolled(Math.max(0, middle - duration / next / 2))
  }
  const secondsAt = (e: PointerEvent) => {
    const box = track.current?.getBoundingClientRect()
    return box ? left + Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * seen : 0
  }
  const onPointerDown = (e: PointerEvent<HTMLDivElement>, key: Key) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    e.currentTarget.focus()
    e.currentTarget.setPointerCapture(e.pointerId)
    setActive(key)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>, marker: Marker<Key>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) onMove(marker.key, placed(marker, secondsAt(e)))
  }
  const onKeyDown = (e: KeyboardEvent, marker: Marker<Key>) => {
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    onMove(marker.key, placed(marker, marker.value + step * (e.shiftKey ? 10 : 1)))
  }
  const startSelecting = (e: PointerEvent<HTMLDivElement>) => {
    if (!onSelect || e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    setActive(null)
    setScrolled(left)
    selecting.current = { x: e.clientX, seconds: secondsAt(e) }
  }
  const select = (e: PointerEvent<HTMLDivElement>) => {
    const began = selecting.current
    if (!began || Math.abs(e.clientX - began.x) < MIN_DRAG_PX) return
    const now = secondsAt(e)
    onSelect?.(Math.min(began.seconds, now), Math.max(began.seconds, now))
  }
  const stopSelecting = () => { selecting.current = null }

  return (
    <div className="sound-wave">
      <div className={onSelect ? 'sound-track can-select' : 'sound-track'} ref={track} onPointerDown={startSelecting}
        onPointerMove={select} onPointerUp={stopSelecting} onPointerCancel={stopSelecting}>
        <canvas ref={canvas} width={BARS} height={HEIGHT} aria-hidden="true" />
        {regions.filter(({ key }) => key !== tone).map(({ key, from, to }) => (
          <div key={key} className={`sound-region is-${key}`} style={{ left: `${inside(from)}%`, right: `${100 - inside(to)}%` }} />
        ))}
        <div className={tone ? `sound-region is-${tone} is-active` : 'sound-region'} style={{ left: `${inside(from.value)}%`, right: `${100 - inside(to.value)}%` }} />
        {position && <div className="sound-head" ref={head} hidden />}
        {regions.map(({ key, label, from, to }) => percent(to) > 0 && percent(from) < 100 && (
          // Var och en på sin egen rad, så att namnen syns även när styckena ligger på varandra. Korten ovanför gör samma sak med tangentbord.
          <button key={key} type="button" tabIndex={-1} aria-hidden="true" className={`sound-label is-${key}`} style={{ left: `${inside(from)}%` }}
            onPointerDown={(e) => e.stopPropagation()} onClick={() => onPick?.(key)}>{label}</button>
        ))}
        {markers.map((marker) => (
          <div key={marker.key} className={`sound-marker is-${marker.key}${tone ? ` is-${tone}` : ''}`} style={{ left: `${inside(marker.value)}%` }}
            // Utanför det som syns går den ändå att nå med tabb, och då flyttar sig bilden dit.
            data-outside={percent(marker.value) < -0.01 || percent(marker.value) > 100.01 || undefined}
            role="slider" tabIndex={0} aria-label={labels[marker.key]} aria-valuemin={marker.min} aria-valuemax={marker.max}
            aria-valuenow={marker.value} aria-valuetext={text(marker.value)} onFocus={() => setActive(marker.key)}
            onPointerDown={(e) => onPointerDown(e, marker.key)} onPointerMove={(e) => onPointerMove(e, marker)}
            onKeyDown={(e) => onKeyDown(e, marker)} />
        ))}
      </div>
      <div className="sound-below">
        <ul className="sound-times">
          {markers.map(({ key, value }) => <li key={key} className={`is-${key}`}>{labels[key]} <strong>{text(value)}</strong></li>)}
        </ul>
        <div className="sound-zoom" role="group" aria-label={t('sounds.zoom')}>
          <button type="button" className="ap-btn" aria-label={t('sounds.zoomOut')} disabled={zoom === 1} onClick={() => changeZoom(zoom / 2)}>−</button>
          <button type="button" className="ap-btn" aria-label={t('sounds.zoomIn')} disabled={zoom === MAX_ZOOM} onClick={() => changeZoom(zoom * 2)}>+</button>
        </div>
      </div>
    </div>
  )
}
