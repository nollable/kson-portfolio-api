import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addSound, putRev } from '../../../../api/sounds'
import type { SoundCategory, SoundClip, SoundPlacement } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import { openAudio } from '../../../mc/room/sound/audio'
import { TextInput } from '../../../form/TextInput'
import { firstSound, MIN_REV_S, suggestVolume } from './analyse'
import Field from './Field'
import PlacementField from './PlacementField'
import { cut, mono, NO_TOOLS, type Tools, wavBytes } from './process'
import { canBeSentAsIs, channelsOf, MAX_BYTES, wavFile } from './readSound'
import { beforeSeam, CATEGORIES, firstPlacement, firstTimes, minSeconds } from './soundForm'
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

/** Det biten blir: ett eget ljud, eller gaspådraget till en motor som redan finns. */
type Target = SoundCategory | 'REV'

/** Det som avgör hur biten låter. */
interface Cut {
  part: { from: number; to: number }
  tools: Tools
  target: Target
  loop: boolean
}

/** Längre än så tar servern inte emot, se SoundClip i backend. */
const MAX_SECONDS = 600
const FADES = [0, 0.1, 0.5, 1, 2, 4]

const categoryOf = (target: Target): SoundCategory => (target === 'REV' ? 'ENGINE' : target)
/** Effekter och gaspådrag hörs bara en gång i garaget. */
const canLoop = (target: Target) => target !== 'REV' && target !== 'EFFECT'

interface SoundWorkshopProps {
  open: OpenFile
  /** Motorerna som kan få ett gaspådrag. */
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
  const [tools, setTools] = useState<Tools>(NO_TOOLS)
  const [target, setTarget] = useState<Target>(open.category)
  const [placement, setPlacement] = useState<SoundPlacement | null>(firstPlacement(open.category))
  const [engine, setEngine] = useState('')
  const [name, setName] = useState(open.name)
  const [credit, setCredit] = useState(open.credit)
  const [sourceUrl, setSourceUrl] = useState(open.sourceUrl)
  /** Något är ändrat sedan den förra biten sparades. */
  const [touched, setTouched] = useState(false)
  /** Biten upprepas tills man stoppar, som i garaget. */
  const [loop, setLoop] = useState(false)
  /** Det som låter just nu: var i filen det är klippt, och stycket som upprepas. */
  const [heard, setHeard] = useState<{ from: number; speed: number; loopStart: number; loopEnd: number } | null>(null)
  const [saved, setSaved] = useState<string[]>([])
  useUnsavedChanges(touched)
  // Verktyget öppnas ovanför listan, som kan vara lång.
  useEffect(() => {
    title.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
    title.current?.focus({ preventScroll: true })
  }, [])

  const now: Cut = { part, tools, target, loop }
  const category = categoryOf(target)
  const loops = canLoop(target)
  const seconds = (part.to - part.from) / tools.speed
  const whole = part.from === 0 && part.to === duration && Object.entries(tools).every(([key, value]) => value === NO_TOOLS[key as keyof Tools])
  const channels = category === 'MUSIC' ? buffer.numberOfChannels : 1
  const size = Math.min(wavBytes(seconds, sampleRate, channels), Math.max(MAX_BYTES, wavBytes(seconds, sampleRate, 1)))
  const least = target === 'REV' ? MIN_REV_S : minSeconds(category)
  const chosenEngine = engine || engines[0]?.id

  const render = (of: Cut) => {
    const all = channelsOf(buffer)
    return cut(of.target === 'MUSIC' ? all : mono(all), sampleRate, of.part.from, of.part.to, of.tools)
  }
  const play = (of: Cut, atSeam = false) => {
    const audio = openAudio()
    if (!audio) return
    const result = render(of)
    if (result[0].length === 0) return
    const sound = audio.createBuffer(result.length, result[0].length, sampleRate)
    result.forEach((samples, channel) => sound.copyToChannel(samples, channel))
    const once = !of.loop || !canLoop(of.target)
    const kind = categoryOf(of.target)
    const times = once ? { start: 0, loopStart: 0, loopEnd: sound.duration } : firstTimes(kind, result[0], sampleRate)
    setHeard({ from: of.part.from, speed: of.tools.speed, ...times })
    listen.play({
      id: '', name, category: kind, placement: null, audioUrl: '', ...times, volume: 1, rev: null, credit: '', sourceUrl: '', version: 0,
    }, { file: sound, once, from: atSeam ? beforeSeam(times) : times.start })
  }
  /** Loopas biten fortsätter den låta medan man ändrar, och börjar om strax före skarven. */
  const change = (values: Partial<Cut>) => {
    const next = { ...now, ...values }
    if (next.loop && canLoop(next.target)) listen.refresh(() => play(next, true))
    else listen.stop()
    if (values.part) setPart(values.part)
    if (values.tools) setTools(values.tools)
    if (values.target) setTarget(values.target)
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
      const original = whole && file && await canBeSentAsIs(file) ? file : null
      const sent = original ?? wavFile(result, sampleRate, name || 'ljud')
      const length = result[0].length / sampleRate
      if (target === 'REV') {
        await putRev(chosenEngine, sent, 0, length)
        return t('sounds.savedRev', { name: engines.find(({ id }) => id === chosenEngine)?.name })
      }
      const times = firstTimes(category, result[0], sampleRate)
      await addSound(sent, {
        name, category, placement, ...times, volume: suggestVolume(result[0], sampleRate, times, category), credit, sourceUrl,
      })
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
    : seconds > MAX_SECONDS || (size > MAX_BYTES && !(whole && file && file.size <= MAX_BYTES)) ? t('sounds.tooLong') : null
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
        <h3 id="sound-step-1">{t('sounds.step1')}</h3>
        <Waveform file={buffer} onSelect={select} position={readPosition}
          markers={[{ key: 'from', value: part.from, min: 0, max: part.to - 0.05 }, { key: 'to', value: part.to, min: part.from + 0.05, max: duration }]}
          labels={{ from: t('sounds.marker.from'), to: t('sounds.marker.to') }}
          onMove={(key, value) => change({ part: { ...part, [key]: value } })} />
        <div className="af-inline">
          <button type="button" className="ap-btn primary" onClick={() => (listen.playing ? listen.stop() : play(now))}>
            {t(listen.playing ? 'edit.stop' : 'sounds.listenPart')}
          </button>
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
        {loops && (
          <span className="af-hint">
            {t('sounds.loopHint')}
            {listen.playing && loop && heard && heard.loopStart > 0 && (
              <> {t('sounds.loopedPart', { from: text(heard.from + heard.loopStart * heard.speed), to: text(heard.from + heard.loopEnd * heard.speed) })}</>
            )}
          </span>
        )}
      </section>

      <details className="sound-step">
        <summary>{t('sounds.step2')}</summary>
        <div className="sound-tools">
          {(['fadeIn', 'fadeOut'] as const).map((tool) => (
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

      <section className="sound-step" aria-labelledby="sound-step-3">
        <h3 id="sound-step-3">{t('sounds.step3')}</h3>
        <fieldset className="sound-categories">
          <legend className="sr-only">{t('sounds.category')}</legend>
          {[...CATEGORIES, ...(engines.length ? ['REV' as const] : [])].map((choice) => (
            <label key={choice} className={choice === target ? 'is-chosen' : undefined}>
              <input type="radio" name="sound-target" value={choice} checked={choice === target} onChange={() => {
                change({ target: choice })
                setPlacement(choice === 'REV' ? null : firstPlacement(choice))
              }} />
              <strong>{t(`sounds.categories.${choice}`)}</strong>
              <span>{t(`sounds.about.${choice}`)}</span>
            </label>
          ))}
        </fieldset>
        {target === 'REV' ? (
          <Field label={t('sounds.revFor')}>
            <select value={chosenEngine} onChange={(e) => { setTouched(true); setEngine(e.target.value) }}>
              {engines.map((clip) => <option key={clip.id} value={clip.id}>{clip.name}</option>)}
            </select>
          </Field>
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
