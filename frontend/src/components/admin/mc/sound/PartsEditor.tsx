import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SoundClip } from '../../../../api/types'
import { minLength, PARTS, type PartName, type Parts, type Range, suggestPart } from './parts'
import PlayButton from './PlayButton'
import { beforeSeam } from './soundForm'
import type { Listen } from './useListen'
import { useSeconds } from './useSeconds'
import Waveform from './Waveform'

interface PartsEditorProps {
  file: AudioBuffer
  parts: Parts
  onChange: (parts: Parts) => void
  /** Gör delarna till något som går att spela, med filen om den inte finns på servern än. */
  prepare: (parts: Parts) => { clip: SoundClip; file?: AudioBuffer } | null
  listen: Listen
  position: () => number | null
  /** Delar som ligger i en annan fil, avkodade om de har hunnit hämtas. */
  ownFiles?: Partial<Record<PartName, AudioBuffer | undefined>>
  /** Mer att göra med delen som är vald. */
  extra?: (part: PartName) => ReactNode
}

/** En motors fyra delar: klicka i dem som finns, och dra i bilden för att visa var de ligger. */
export default function PartsEditor({ file, parts, onChange, prepare, listen, position, ownFiles = {}, extra }: PartsEditorProps) {
  const { t } = useTranslation('adminMc')
  const text = useSeconds()
  const [active, setActive] = useState<PartName>('IDLE')
  const name = (part: PartName) => t(`sounds.part.${part}`)
  const isOwn = (part: PartName) => part in ownFiles
  const shown = isOwn(active) ? ownFiles[active] : file

  /** Lyssnar på en del för sig. Tomgången loopas, så att skarven hörs. */
  const play = (part: PartName, all: Parts, again = false) => {
    const range = all[part]
    const ready = range && prepare(all)
    if (!ready) return
    const { clip } = ready
    if (part === 'IDLE') {
      listen.play({ ...clip, start: clip.loopStart, startEnd: null }, {
        file: ready.file, what: part, from: again ? beforeSeam(clip) : clip.loopStart,
      })
      return
    }
    const once = part === 'START' ? { audioUrl: clip.audioUrl, start: clip.start, end: clip.startEnd ?? clip.loopStart } : part === 'REV' ? clip.rev : clip.leave
    if (!once) return
    listen.play({ ...clip, audioUrl: once.audioUrl, start: once.start, startEnd: null, loopStart: once.start, loopEnd: once.end, rev: null, leave: null }, {
      file: once.audioUrl === clip.audioUrl ? ready.file : undefined, once: true, what: part,
    })
  }
  const change = (part: PartName, range: Range | null) => {
    const next = { ...parts, [part]: range } as Parts
    if (listen.what === part && range) listen.refresh(() => play(part, next, true))
    else listen.stop()
    onChange(next)
  }
  const choose = (part: PartName) => {
    setActive(part)
    if (!parts[part]) change(part, suggestPart(part, parts, file.getChannelData(0), file.sampleRate))
  }
  const remove = (part: PartName) => {
    change(part, null)
    setActive('IDLE')
  }

  const range = parts[active] ?? parts.IDLE
  const least = minLength(active)
  const select = (from: number, to: number) => {
    const end = Math.min(shown?.duration ?? to, Math.max(to, from + least))
    change(active, { from: Math.max(0, Math.min(from, end - least)), to: end })
  }

  return (
    <div className="sound-parts">
      <p className="af-hint">{t('sounds.partsHint')}</p>
      <ul className="sound-part-list">
        {PARTS.map((part) => {
          const at = parts[part]
          const classes = ['sound-part', `is-${part}`, at ? 'is-on' : '', part === active ? 'is-active' : '', listen.stage === part ? 'is-heard' : '']
          return (
            <li key={part} className={classes.filter(Boolean).join(' ')}>
              <button type="button" className="sound-part-pick" aria-pressed={part === active} onClick={() => choose(part)}>
                <strong>{name(part)}</strong>
                <span>{at ? `${text(at.from)} – ${text(at.to)}` : t('sounds.addPart')}</span>
                <small>{isOwn(part) && at ? t('sounds.ownFile') : t(`sounds.aboutPart.${part}`)}</small>
              </button>
              {at && (
                <div className="sound-part-actions">
                  <PlayButton playing={listen.what === part} what={name(part)} onStop={listen.stop} onPlay={() => { setActive(part); play(part, parts) }}>
                    {t('edit.listen')}
                  </PlayButton>
                  {part !== 'IDLE' && (
                    <button type="button" className="ap-btn" aria-label={t('sounds.removePart', { part: name(part) })} onClick={() => remove(part)}>×</button>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      <p className="sound-now">{t('sounds.nowSelecting')} <strong className={`is-${active}`}>{name(active)}</strong></p>
      {shown ? (
        <Waveform key={isOwn(active) ? active : 'file'} file={shown} tone={active} onSelect={select} position={isOwn(active) ? undefined : position}
          markers={[
            { key: 'from', value: range.from, min: 0, max: range.to - least },
            { key: 'to', value: range.to, min: range.from + least, max: shown.duration },
          ]}
          labels={{ from: t('sounds.partFrom', { part: name(active) }), to: t('sounds.partTo', { part: name(active) }) }}
          onMove={(key, seconds) => change(active, { ...range, [key]: seconds })}
          regions={isOwn(active) ? [] : PARTS.filter((part) => !isOwn(part)).flatMap((part) => {
            const at = parts[part]
            return at ? [{ key: part, label: name(part), ...at }] : []
          })}
          onPick={(part) => setActive(part as PartName)} />
      ) : <p className="muted">{t('sounds.loadingFile')}</p>}
      <div className="af-inline">
        <PlayButton primary playing={listen.what === 'drive'} onStop={listen.stop} onPlay={() => {
          const ready = prepare(parts)
          if (ready) listen.drive(ready.clip, ready.file)
        }}>{t('sounds.drive')}</PlayButton>
        <span className="muted">{t('sounds.driveHint')}</span>
        {extra?.(active)}
      </div>
    </div>
  )
}

