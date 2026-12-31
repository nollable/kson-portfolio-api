import { type KeyboardEvent, type PointerEvent, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { peaks } from './analyse'
import { type Marker, placed } from './soundForm'

interface WaveformProps<Key extends string> {
  file: AudioBuffer
  /** I ordning. Det mellan de två sista är det som används. */
  markers: Marker<Key>[]
  onMove: (key: Key, seconds: number) => void
  labels: Record<Key, string>
  /** Var i filen det låter just nu. */
  position?: () => number | null
}

const HEIGHT = 96
const BARS = 480
const STEPS: Partial<Record<string, number>> = { ArrowLeft: -0.01, ArrowRight: 0.01, PageDown: -0.5, PageUp: 0.5 }

/** Ljudet som en bild, med markörer att dra i. Piltangenterna flyttar en hundradel, med skift en tiondel. */
export default function Waveform<Key extends string>({ file, markers, onMove, labels, position }: WaveformProps<Key>) {
  const { i18n } = useTranslation()
  const canvas = useRef<HTMLCanvasElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLDivElement>(null)
  const { duration } = file
  const percent = (seconds: number) => `${Math.min(100, (seconds / duration) * 100)}%`
  const text = (seconds: number) =>
    `${new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(seconds)} s`

  useEffect(() => {
    const element = canvas.current
    const paint = element?.getContext?.('2d')
    if (!element || !paint) return
    const heights = peaks(file.getChannelData(0), BARS)
    const loudest = Math.max(...heights) || 1
    paint.clearRect(0, 0, BARS, HEIGHT)
    paint.fillStyle = getComputedStyle(element).color
    heights.forEach((height, x) => {
      const size = Math.max(1, (height / loudest) * (HEIGHT - 4))
      paint.fillRect(x, (HEIGHT - size) / 2, 1, size)
    })
  }, [file])

  useEffect(() => {
    if (!position) return
    let frame = requestAnimationFrame(function draw() {
      const at = position()
      if (head.current) {
        head.current.hidden = at === null
        if (at !== null) head.current.style.left = `${(at / duration) * 100}%`
      }
      frame = requestAnimationFrame(draw)
    })
    return () => cancelAnimationFrame(frame)
  }, [position, duration])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.currentTarget.focus()
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>, marker: Marker<Key>) => {
    if (!track.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const box = track.current.getBoundingClientRect()
    onMove(marker.key, placed(marker, ((e.clientX - box.left) / box.width) * duration))
  }
  const onKeyDown = (e: KeyboardEvent, marker: Marker<Key>) => {
    const step = STEPS[e.key]
    if (!step) return
    e.preventDefault()
    onMove(marker.key, placed(marker, marker.value + step * (e.shiftKey ? 10 : 1)))
  }

  const [from, to] = markers.slice(-2)
  return (
    <div className="sound-wave">
      <div className="sound-track" ref={track}>
        <canvas ref={canvas} width={BARS} height={HEIGHT} aria-hidden="true" />
        <div className="sound-region" style={{ left: percent(from.value), right: `calc(100% - ${percent(to.value)})` }} />
        {position && <div className="sound-head" ref={head} hidden />}
        {markers.map((marker) => (
          <div key={marker.key} className={`sound-marker is-${marker.key}`} style={{ left: percent(marker.value) }}
            role="slider" tabIndex={0} aria-label={labels[marker.key]} aria-valuemin={marker.min} aria-valuemax={marker.max}
            aria-valuenow={marker.value} aria-valuetext={text(marker.value)}
            onPointerDown={onPointerDown} onPointerMove={(e) => onPointerMove(e, marker)}
            onKeyDown={(e) => onKeyDown(e, marker)} />
        ))}
      </div>
      <ul className="sound-times">
        {markers.map(({ key, value }) => <li key={key} className={`is-${key}`}>{labels[key]} <strong>{text(value)}</strong></li>)}
      </ul>
    </div>
  )
}
