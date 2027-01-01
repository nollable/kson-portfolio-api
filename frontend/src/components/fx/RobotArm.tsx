// Robotarmen (Konami-påskägget): plockar ett virus från kabeln och slänger det i papperskorgen.
// Vinklarna och tiderna ligger i index.css (robot-shoulder, robot-elbow).
// Liggande karta: roboten ritas ovanpå kartan. Stående (mobil): en egen scen med robotdelen beskuren och i full storlek.
import { useEffect, useRef } from 'react'
import { useMapLayout } from '../map/layout'
import { Sprite } from '../map/sprites'
import { useTranslation } from 'react-i18next'

export default function RobotArm() {
  const { t } = useTranslation()
  const L = useMapLayout()
  // Scrolla så att roboten och pratbubblan hamnar mitt på skärmen, inte kartans överkant.
  const ref = useRef<HTMLDivElement & SVGSVGElement>(null)
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ref.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  }, [])

  if (L.vertical) {
    return (
      <div className="robot-scene" aria-hidden="true">
        <div className="robot-scene-card" ref={ref}>
          <p className="robot-scene-hello px">{t('robot.helloScene')}</p>
          <svg className="robot-scene-svg" viewBox="430 90 340 280">
            <path className="cable" d="M 430 180 H 668" />
            {/* Vanlig trafik: gröna paket som lugnt åker in till Pi:n. Viruset kommer ikapp dem i dubbla farten. */}
            {[0, 0.8, 1.6].map((d) => (
              <rect key={d} className="robot-good-pkt" x={-5} y={175} width={10} height={10} style={{ animationDelay: `${d}s` }} />
            ))}
            <Sprite kind="pi" cx={700} cy={180} />
            <RobotBody />
          </svg>
        </div>
      </div>
    )
  }

  // Roboten är ritad kring y = 180, så vyn flyttas så att det blir kartans mittlinje även när kartan är högre.
  return (
    <svg ref={ref} className="robot-layer" viewBox={`0 ${180 - L.router.y} ${L.width} ${L.height}`} aria-hidden="true">
      <RobotBody />
      <text className="lbl robot-hello" x={560} y={40} textAnchor="middle">
        {t('robot.helloMap')}
      </text>
    </svg>
  )
}

function RobotBody() {
  return (
    <>
      <g transform="translate(500 180)">
        <g className="robot-virus-cable">
          <rect x={-6} y={-6} width={12} height={12} fill="#f87171" />
          <rect x={-1} y={-10} width={2} height={4} fill="#b91c1c" />
          <rect x={-1} y={6} width={2} height={4} fill="#b91c1c" />
          <rect x={-10} y={-1} width={4} height={2} fill="#b91c1c" />
          <rect x={6} y={-1} width={4} height={2} fill="#b91c1c" />
          <rect x={-9} y={-9} width={3} height={3} fill="#b91c1c" />
          <rect x={6} y={-9} width={3} height={3} fill="#b91c1c" />
          <rect x={-9} y={6} width={3} height={3} fill="#b91c1c" />
          <rect x={6} y={6} width={3} height={3} fill="#b91c1c" />
          <rect x={-4} y={-3} width={2} height={2} fill="#0b0f17" />
          <rect x={2} y={-3} width={2} height={2} fill="#0b0f17" />
          <rect x={-3} y={2} width={6} height={2} fill="#0b0f17" />
        </g>
      </g>
      <g transform="translate(700 210)">
        <g className="robot-virus-dropped">
          <rect x={-6} y={-6} width={12} height={12} fill="#f87171" />
          <rect x={-1} y={-10} width={2} height={4} fill="#b91c1c" />
          <rect x={-1} y={6} width={2} height={4} fill="#b91c1c" />
          <rect x={-10} y={-1} width={4} height={2} fill="#b91c1c" />
          <rect x={6} y={-1} width={4} height={2} fill="#b91c1c" />
          <rect x={-9} y={-9} width={3} height={3} fill="#b91c1c" />
          <rect x={6} y={-9} width={3} height={3} fill="#b91c1c" />
          <rect x={-9} y={6} width={3} height={3} fill="#b91c1c" />
          <rect x={6} y={6} width={3} height={3} fill="#b91c1c" />
          <rect x={-4} y={-3} width={2} height={2} fill="#0b0f17" />
          <rect x={2} y={-3} width={2} height={2} fill="#0b0f17" />
          <rect x={-3} y={2} width={6} height={2} fill="#0b0f17" />
        </g>
      </g>
      <rect x={682} y={224} width={36} height={6} fill="#9aa4b2" />
      <rect x={686} y={230} width={28} height={34} fill="#6b7585" />
      <rect x={692} y={236} width={3} height={22} fill="#4b5563" />
      <rect x={699} y={236} width={3} height={22} fill="#4b5563" />
      <rect x={706} y={236} width={3} height={22} fill="#4b5563" />
      <rect x={536} y={328} width={48} height={24} fill="#f6a04d" />
      <rect x={528} y={348} width={64} height={8} fill="#6b7585" />
      <rect x={544} y={334} width={8} height={8} fill="#0b0f17" />
      <g className="robot-shoulder">
        <rect x={553} y={220} width={14} height={100} fill="#f6a04d" />
        <g className="robot-elbow">
          <rect x={554} y={130} width={12} height={90} fill="#f6a04d" />
          <rect x={550} y={214} width={20} height={14} fill="#3b4a60" />
          <rect x={548} y={122} width={6} height={14} fill="#9aa4b2" />
          <rect x={566} y={122} width={6} height={14} fill="#9aa4b2" />
          <g transform="translate(560 122)">
            <g className="robot-virus-held">
              <rect x={-6} y={-6} width={12} height={12} fill="#f87171" />
              <rect x={-1} y={-10} width={2} height={4} fill="#b91c1c" />
              <rect x={-1} y={6} width={2} height={4} fill="#b91c1c" />
              <rect x={-10} y={-1} width={4} height={2} fill="#b91c1c" />
              <rect x={6} y={-1} width={4} height={2} fill="#b91c1c" />
              <rect x={-9} y={-9} width={3} height={3} fill="#b91c1c" />
              <rect x={6} y={-9} width={3} height={3} fill="#b91c1c" />
              <rect x={-9} y={6} width={3} height={3} fill="#b91c1c" />
              <rect x={6} y={6} width={3} height={3} fill="#b91c1c" />
              <rect x={-4} y={-3} width={2} height={2} fill="#0b0f17" />
              <rect x={2} y={-3} width={2} height={2} fill="#0b0f17" />
              <rect x={-3} y={2} width={6} height={2} fill="#0b0f17" />
            </g>
          </g>
        </g>
      </g>
      <rect x={550} y={312} width={20} height={16} fill="#3b4a60" />
    </>
  )
}
