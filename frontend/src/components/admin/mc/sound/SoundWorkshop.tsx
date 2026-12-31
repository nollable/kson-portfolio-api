import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addSound, putPart } from '../../../../api/sounds'
import type { SoundCategory, SoundClip, SoundPlacement } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import { openAudio } from '../../../mc/room/sound/audio'
import { TextInput } from '../../../form/TextInput'
import { firstSound, MIN_REV_S, suggestVolume } from './analyse'
import Field from './Field'
import { moved, outerRange, type Parts, type Range, suggestParts, withParts } from './parts'
import PartsEditor from './PartsEditor'
import PlacementField from './PlacementField'
import PlayButton from './PlayButton'
import { cut, mono, NO_TOOLS, type Tools, wavBytes } from './process'
import { canBeSentAsIs, channelsOf, MAX_BYTES, wavFile } from './readSound'
import { beforeSeam, CATEGORIES, firstPlacement, minSeconds, toForm } from './soundForm'
import { useListen } from './useListen'
import { useSeconds } from './useSeconds'
import Waveform from './Waveform'

/** Filen som är öppen. Den lämnar aldrig datorn, bara det som sparas ur den. */
export interface OpenFile {
  name: string
  buffer: AudioBuffer
  /** Originalet, om det kom från datorn. */
  file: File | null
  category: SoundCategory
  credit: string
  sourceUrl: string
}

/** Det biten blir: ett eget ljud, eller en del som saknas i en motor som redan är sparad. */
type Target = SoundCategory | 'PART'

/** Det som avgör hur biten låter. */
interface Cut {
  part: Range
  /** Delarna, när det är en motor. */
  parts: Parts
  tools: Tools
  target: Target
  loop: boolean
}

/** Längre än så tar servern inte emot, se SoundClip i backend. */
const MAX_SECONDS = 600
/** En motor skickas som den är om det bara är så här mycket som inte används. En MP3 är mycket mindre än biten som WAV. */
const SPARE_S = 3
const FADES = [0, 0.1, 0.5, 1, 2, 4]

const categoryOf = (target: Target): SoundCategory => (target === 'PART' ? 'ENGINE' : target)
/** Musik och miljö loopas i garaget. En motor har en egen vy där tomgången loopas. */
const canLoop = (target: Target) => target === 'MUSIC' || target === 'AMBIENCE'
/** Biten som klipps ut ur filen. */
const rangeOf = ({ target, part, parts }: Cut): Range => (target === 'ENGINE' ? outerRange(parts) : part)
/** Kanterna på en motor hörs inte för sig, så där finns inget att tona. */
const toolsOf = ({ target, tools }: Cut): Tools => (target === 'ENGINE' ? { ...tools, fadeIn: 0, fadeOut: 0 } : tools)

interface SoundWorkshopProps {
  open: OpenFile
  /** Motorerna som kan få en del till. */
  engines: SoundClip[]
  onClose: () => void
}

/** Klipper ut en eller flera bitar ur en fil och sparar dem i biblioteket. */
export default function SoundWorkshop({ open, engines, onClose }: SoundWorkshopProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const text = useSeconds()
  const queryClient = useQueryClient()
  const listen = useListen()
  const title = useRef<HTMLHeadingElement>(null)
  const { buffer, file } = open
  const { duration, sampleRate } = buffer

  const [part, setPart] = useState({ from: 0, to: duration })
  const [parts, setParts] = useState(() => suggestParts(buffer.getChannelData(0), sampleRate))
  const [tools, setTools] = useState<Tools>(NO_TOOLS)
  const [target, setTarget] = useState<Target>(open.category)
  const [placement, setPlacement] = useState<SoundPlacement | null>(firstPlacement(open.category))
  const [engine, setEngine] = useState('')
  const [enginePart, setEnginePart] = useState<'REV' | 'LEAVE'>('REV')
  const [name, setName] = useState(open.name)
  const [credit, setCredit] = useState(open.credit)
  const [sourceUrl, setSourceUrl] = useState(open.sourceUrl)
  /** Något är ändrat sedan den förra biten sparades. */
  const [touched, setTouched] = useState(false)
  /** Biten upprepas tills man stoppar, som i garaget. */
  const [loop, setLoop] = useState(false)
  /** Var i filen det som låter är klippt. */
  const [heard, setHeard] = useState<{ from: number; speed: number } | null>(null)
  const [saved, setSaved] = useState<string[]>([])
  useUnsavedChanges(touched)
  // Verktyget öppnas ovanför listan, som kan vara lång.
  useEffect(() => {
    title.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    title.current?.focus({ preventScroll: true })
  }, [])

  const now: Cut = { part, parts, tools, target, loop }
  const category = categoryOf(target)
  const loops = canLoop(target)
  const range = rangeOf(now)
  const seconds = (range.to - range.from) / tools.speed
  const unchanged = Object.entries(toolsOf(now)).every(([key, value]) => value === NO_TOOLS[key as keyof Tools])
    && duration - (range.to - range.from) <= (target === 'ENGINE' ? SPARE_S : 0)
  const channels = category === 'MUSIC' ? buffer.numberOfChannels : 1
  const size = Math.min(wavBytes(seconds, sampleRate, channels), Math.max(MAX_BYTES, wavBytes(seconds, sampleRate, 1)))
  const least = target === 'PART' ? MIN_REV_S : minSeconds(category)
  const chosenEngine = engine || engines[0]?.id

  const render = (of: Cut) => {
    const all = channelsOf(buffer)
    const { from, to } = rangeOf(of)
    return cut(of.target === 'MUSIC' ? all : mono(all), sampleRate, from, to, toolsOf(of))
  }
  /** Ljudet så som det sparas, men utan att det har fått någon adress. */
  const describe = (of: Cut, length: number): SoundClip => {
    const clip: SoundClip = {
      id: '', name, category: categoryOf(of.target), placement: null, audioUrl: '', start: 0, startEnd: null, loopStart: 0, loopEnd: length,
      volume: 1, rev: null, leave: null, credit, sourceUrl, version: 0,
    }
    return of.target === 'ENGINE' ? withParts(clip, moved(of.parts, rangeOf(of).from, of.tools.speed)) : clip
  }
  const prepare = (of: Cut): { clip: SoundClip; file: AudioBuffer } | null => {
    const audio = openAudio()
    const result = audio && render(of)
    if (!result || result[0].length === 0) return null
    const sound = audio.createBuffer(result.length, result[0].length, sampleRate)
    result.forEach((samples, channel) => sound.copyToChannel(samples, channel))
    setHeard({ from: rangeOf(of).from, speed: of.tools.speed })
    return { clip: describe(of, result[0].length / sampleRate), file: sound }
  }
  const play = (of: Cut, atSeam = false) => {
    const ready = prepare(of)
    if (!ready) return
    listen.play(ready.clip, { file: ready.file, once: !of.loop || !canLoop(of.target), from: atSeam ? beforeSeam(ready.clip) : 0 })
  }
  /** Loopas biten fortsätter den låta medan man ändrar, och börjar om strax före skarven. */
  const change = (values: Partial<Cut>) => {
    const next = { ...now, ...values }
    if (next.loop && canLoop(next.target)) listen.refresh(() => play(next, true))
    else listen.stop()
    if (values.part) setPart(values.part)
    if (values.parts) setParts(values.parts)
    if (values.tools) setTools(values.tools)
    if (values.target) setTarget(values.target)
    setTouched(true)
    save.reset()
  }
  /** PartsEditor sköter själv det som låter. */
  const changeParts = (next: Parts) => {
    setParts(next)
    setTouched(true)
    save.reset()
  }
  const changeTools = (values: Partial<Tools>) => change({ tools: { ...tools, ...values } })
  const select = (from: number, to: number) => change({ part: { from, to } })

  const { position } = listen
  /** Strecket visar var i originalet man är, även när hastigheten är en annan. */
  const readPosition = useCallback(() => {
    const at = position()
    return at === null || !heard ? null : heard.from + at * heard.speed
  }, [position, heard])

  const save = useMutation({
    mutationFn: async () => {
      const result = render(now)
      const original = unchanged && file && await canBeSentAsIs(file) ? file : null
      const sent = original ?? wavFile(result, sampleRate, name || 'ljud')
      const length = result[0].length / sampleRate
      if (target === 'PART') {
        await putPart(chosenEngine, enginePart, sent, { start: 0, end: length })
        return t('sounds.savedPartOf', { part: t(`sounds.part.${enginePart}`), name: engines.find(({ id }) => id === chosenEngine)?.name })
      }
      const clip = describe(now, length)
      const volume = suggestVolume(result[0], sampleRate, clip, category)
      // I originalet ligger delarna där de är markerade.
      const times = original && target === 'ENGINE' ? withParts(clip, parts) : clip
      await addSound(sent, { ...toForm(times), placement, volume })
      return name
    },
    onMutate: listen.stop,
    onSuccess: async (what) => {
      setSaved((before) => [...before, what])
      setTouched(false)
      setName('')
      await queryClient.invalidateQueries()
    },
  })

  const close = async () => {
    const yes = !touched || await ask({
      message: t('sounds.confirmClose'), yes: t('sounds.closeAnyway'), no: t('sounds.keepCutting'), danger: true,
    })
    if (yes) onClose()
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  const problem = seconds < least ? t('sounds.tooShort', { seconds: text(least) })
    : seconds > MAX_SECONDS || (size > MAX_BYTES && !(unchanged && file && file.size <= MAX_BYTES)) ? t('sounds.tooLong') : null
  const canSkipSilence = part.from === 0 && part.to === duration

  return (
    <form className="admin-card af sound-workshop" onSubmit={onSubmit}>
      <div className="sound-row">
        <div>
          <h2 ref={title} tabIndex={-1}>{t('sounds.workshop', { name: open.name })}</h2>
          <p className="muted">{t('sounds.workshopHint', { length: text(duration) })}</p>
        </div>
        <button type="button" className="ap-btn" onClick={() => void close()}>{t(saved.length ? 'sounds.done' : 'admin:common.cancel')}</button>
      </div>

      <section className="sound-step" aria-labelledby="sound-step-1">
        <h3 id="sound-step-1">{t('sounds.stepKind')}</h3>
        <fieldset className="sound-categories">
          <legend className="sr-only">{t('sounds.category')}</legend>
          {[...CATEGORIES, ...(engines.length ? ['PART' as const] : [])].map((choice) => (
            <label key={choice} className={choice === target ? 'is-chosen' : undefined}>
              <input type="radio" name="sound-target" value={choice} checked={choice === target} onChange={() => {
                change({ target: choice })
                setPlacement(choice === 'PART' ? null : firstPlacement(choice))
              }} />
              <strong>{t(`sounds.categories.${choice}`)}</strong>
              <span>{t(`sounds.about.${choice}`)}</span>
            </label>
          ))}
        </fieldset>
      </section>

      <section className="sound-step" aria-labelledby="sound-step-2">
        <h3 id="sound-step-2">{t('sounds.stepSelect')}</h3>
        {target === 'ENGINE' ? (
          <PartsEditor file={buffer} parts={parts} onChange={changeParts} listen={listen} position={readPosition}
            prepare={(next) => prepare({ ...now, parts: next })} />
        ) : (
          <>
            <Waveform file={buffer} onSelect={select} position={readPosition}
              markers={[{ key: 'from', value: part.from, min: 0, max: part.to - 0.05 }, { key: 'to', value: part.to, min: part.from + 0.05, max: duration }]}
              labels={{ from: t('sounds.marker.from'), to: t('sounds.marker.to') }}
              onMove={(key, value) => change({ part: { ...part, [key]: value } })} />
            <div className="af-inline">
              <PlayButton primary playing={listen.playing} onPlay={() => play(now)} onStop={listen.stop}>{t('sounds.listenPart')}</PlayButton>
              {loops && (
                <>
                  <button type="button" className={loop ? 'ap-btn primary' : 'ap-btn'} aria-pressed={loop} onClick={() => {
                    setLoop(!loop)
                    // Låter det redan hörs skillnaden direkt.
                    if (listen.playing) play({ ...now, loop: !loop })
                  }}>{t('sounds.loop')}</button>
                  <button type="button" className="ap-btn" onClick={() => { setLoop(true); play({ ...now, loop: true }, true) }}>
                    {t('sounds.listenSeam')}
                  </button>
                </>
              )}
              {canSkipSilence ? (
                <button type="button" className="ap-btn" onClick={() => {
                  const samples = buffer.getChannelData(0)
                  select(firstSound(samples, sampleRate), duration - firstSound(samples.toReversed(), sampleRate))
                }}>{t('sounds.skipSilence')}</button>
              ) : <button type="button" className="ap-btn" onClick={() => select(0, duration)}>{t('sounds.selectAll')}</button>}
              <span className="muted">{t('sounds.partLength', { length: text(seconds) })}</span>
            </div>
            {loops && <span className="af-hint">{t('sounds.loopHint')}</span>}
          </>
        )}
      </section>

      <details className="sound-step">
        <summary>{t('sounds.stepAdjust')}</summary>
        <div className="sound-tools">
          {target !== 'ENGINE' && (['fadeIn', 'fadeOut'] as const).map((tool) => (
            <Field key={tool} label={t(`sounds.${tool}`)}>
              <select value={tools[tool]} onChange={(e) => changeTools({ [tool]: Number(e.target.value) })}>
                {FADES.map((length) => <option key={length} value={length}>{length ? text(length) : t('sounds.noFade')}</option>)}
              </select>
            </Field>
          ))}
          <Field label={t('sounds.speed', { percent: Math.round(tools.speed * 100) })} hint={t('sounds.speedHint')}>
            <input type="range" min={50} max={150} step={1} value={Math.round(tools.speed * 100)}
              onChange={(e) => changeTools({ speed: Number(e.target.value) / 100 })} />
          </Field>
          <label className="af-check">
            <input type="checkbox" checked={tools.even} onChange={(e) => changeTools({ even: e.target.checked })} />
            {t('sounds.even')}
          </label>
        </div>
      </details>

      <section className="sound-step" aria-labelledby="sound-step-4">
        <h3 id="sound-step-4">{t('sounds.stepSave')}</h3>
        {target === 'PART' ? (
          <div className="sound-tools">
            <Field label={t('sounds.partFor')}>
              <select value={chosenEngine} onChange={(e) => { setTouched(true); setEngine(e.target.value) }}>
                {engines.map((clip) => <option key={clip.id} value={clip.id}>{clip.name}</option>)}
              </select>
            </Field>
            <Field label={t('sounds.whichPart')} hint={t('sounds.replacesPart')}>
              <select value={enginePart} onChange={(e) => { setTouched(true); setEnginePart(e.target.value as 'REV' | 'LEAVE') }}>
                {(['REV', 'LEAVE'] as const).map((choice) => <option key={choice} value={choice}>{t(`sounds.part.${choice}`)}</option>)}
              </select>
            </Field>
          </div>
        ) : (
          <>
            <Field label={t('sounds.name')}>
              <TextInput required maxLength={80} value={name} placeholder={t(`sounds.example.${target}`)}
                onChange={(e) => { setTouched(true); setName(e.target.value) }} />
            </Field>
            <PlacementField category={target} value={placement} onChange={(next) => { setTouched(true); setPlacement(next) }} />
            <details className="sound-source" open={Boolean(credit || sourceUrl) || undefined}>
              <summary>{t('sounds.sourceTitle')}</summary>
              <Field label={t('sounds.credit')} hint={t('sounds.creditHint')}>
                <TextInput maxLength={200} value={credit} onChange={(e) => { setTouched(true); setCredit(e.target.value) }} />
              </Field>
              <Field label={t('sounds.source')}>
                <TextInput type="url" maxLength={500} placeholder="https://freesound.org/..." value={sourceUrl}
                  onChange={(e) => { setTouched(true); setSourceUrl(e.target.value) }} />
              </Field>
            </details>
          </>
        )}
      </section>

      {problem && <p className="error">{problem}</p>}
      {save.error && <p className="error" role="alert">{t('sounds.uploadFailed', { message: save.error.message })}</p>}
      <div className="af-inline">
        <button type="submit" className="btn primary" disabled={save.isPending || problem !== null}>
          {t(save.isPending ? 'admin:edit.saving' : 'sounds.save')}
        </button>
        <span role="status">{saved.length > 0 && !touched && t('sounds.savedPart', { name: saved.at(-1) })}</span>
      </div>
    </form>
  )
}
