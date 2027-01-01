import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getHealth, getProjects } from '../../api/client'
import { useHomelab } from '../../hooks/useHomelab'
import { deriveMap } from '../map/topology'
import type { TerminalLine } from './commands'
import { knownCommand, PROMPT, welcome, runCommand } from './commands'
import { trackClick } from '../../api/stats'
import { useTranslation } from 'react-i18next'

/** Snabbknappar under terminalen på mobil, där det är jobbigt att skriva. */
const QUICK = ['help', 'whoami', 'status', 'uptime', 'projects', 'clear']

interface TerminalProps {
  onExit: () => void
}

export default function Terminal({ onExit }: TerminalProps) {
  const { t } = useTranslation()
  const [lines, setLines] = useState<TerminalLine[]>(welcome)
  const [input, setInput] = useState('')
  const bodyRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Esc stänger, och sidan bakom scrollar inte medan fönstret är öppet.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onExit()
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onExit])

  // Mobil: tangentbordet krymper den synliga ytan men inte 100vh. Följ visualViewport så att raden man skriver på syns.
  const backdropRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const fit = () => {
      const el = backdropRef.current
      if (!el) return
      el.style.height = `${vv.height}px`
      el.style.top = `${vv.offsetTop}px`
      bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight })
    }
    fit()
    vv.addEventListener('resize', fit)
    vv.addEventListener('scroll', fit)
    return () => {
      vv.removeEventListener('resize', fit)
      vv.removeEventListener('scroll', fit)
    }
  }, [])
  // På touch öppnas inte tangentbordet direkt, snabbknapparna räcker långt.
  const touch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  // Håll senaste raden synlig.
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight })
  }, [lines])

  const { data: summary } = useHomelab()
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: getProjects })
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth })
  const healthText = health.data ? JSON.stringify(health.data) : health.error ? t('terminal.noServer') : '...'

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    run(input)
  }

  function run(input: string) {
    const known = knownCommand(input)
    if (known) trackClick(`terminal:${known}`)
    const result = runCommand(input, { map: deriveMap(summary, {}), projects, health: healthText })
    if (result.type === 'exit') {
      onExit()
      return
    }
    if (result.type === 'clear') {
      setLines([])
      setInput('')
      return
    }
    if (result.type === 'navigate') {
      setLines(prev => [
        ...prev,
        { text: `${PROMPT} ${input}`, kind: 'cmd' },
        { text: result.text, kind: 'out' }
      ])
      setInput('')
      window.setTimeout(() => window.location.assign(result.href), 700)
      return
    }
    if (result.type === 'print') {
      setLines(prev => [
        ...prev,
        { text: `${PROMPT} ${input}`, kind: 'cmd' },
        { text: result.text, kind: 'out' }
      ])
    }
    setInput('')
  }

  return (
    <div className="terminal-backdrop" ref={backdropRef} onMouseDown={(e) => e.target === e.currentTarget && onExit()}>
      <div
        className="terminal"
        role="dialog"
        aria-modal="true"
        aria-label="kson.nu terminal"
        onClick={() => inputRef.current?.focus()}
      >
        <div className="terminal-bar">
          <span className="terminal-dots" aria-hidden="true"><i /><i /><i /></span>
          <span>kson@pi5: ~</span>
          <button type="button" className="terminal-exit" onClick={onExit} aria-label={t('terminal.close')}>x</button>
        </div>
        <div className="terminal-body" ref={bodyRef}>
          {lines.map((l, i) => (
            <div key={i} className={l.kind === 'cmd' ? 'terminal-line cmd' : 'terminal-line'}>{l.text}</div>
          ))}
          <form className="terminal-form" onSubmit={submit}>
            <label htmlFor="cmd"><span className="prompt-host">{PROMPT.slice(0, -2)}</span>{PROMPT.slice(-2)}</label>
            <input id="cmd" ref={inputRef} value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" spellCheck={false} autoCapitalize="off" autoCorrect="off" enterKeyHint="send" autoFocus={!touch} />
          </form>
        </div>
        <div className="terminal-quick">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={(e) => { e.stopPropagation(); run(q) }}>{q}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
