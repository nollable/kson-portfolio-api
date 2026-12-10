import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getHealth, getProjects } from '../../api/client'
import { useHomelab } from '../../hooks/useHomelab'
import { deriveMap } from '../map/topology'
import type { TerminalLine } from './commands'
import { PROMPT, WELCOME, runCommand } from './commands'

interface TerminalProps {
  onExit: () => void
}

export default function Terminal({ onExit }: TerminalProps) {
  const [lines, setLines] = useState<TerminalLine[]>(WELCOME)
  const [input, setInput] = useState('')

  const { data: summary } = useHomelab()
  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: getProjects })
  const health = useQuery({ queryKey: ['health'], queryFn: getHealth })
  const healthText = health.data ? JSON.stringify(health.data) : health.error ? 'curl: (7) kunde inte ansluta till servern' : '...'

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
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
    <div className="terminal">
      <div className="terminal-inner">
        <div className="terminal-bar">
          <span>kson.nu terminal v1.0</span>
          <button type="button" className="terminal-exit" onClick={onExit}>exit</button>
        </div>
        {lines.map((l, i) => (
          <div key={i} className={l.kind === 'cmd' ? 'terminal-line cmd' : 'terminal-line'}>{l.text}</div>
        ))}
        <form className="terminal-form" onSubmit={submit}>
          <label htmlFor="cmd">{PROMPT}</label>
          <input id="cmd" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" spellCheck={false} autoFocus />
        </form>
      </div>
    </div>
  )
}
