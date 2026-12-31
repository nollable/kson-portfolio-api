import { type FormEvent, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../../../../api/admin'
import {
  deleteSound, deleteRev, putRev, replaceAudio, updateSound,
} from '../../../../api/sounds'
import type { AdminMotorcycle, SoundCategory, SoundClip } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { isChanged, useReportChanges, useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import { TextInput } from '../../../form/TextInput'
import { nameWithYear } from '../../../mc/garage/garageText'
import { loadSound } from '../../../mc/room/sound/loadSound'
import { firstSound, MAX_VOLUME } from './analyse'
import Field from './Field'
import FileButton from './FileButton'
import PlacementField from './PlacementField'
import { readSound, toUpload } from './readSound'
import { beforeSeam, CATEGORIES, firstTimes, loopMarkers, revMarkers, type SoundForm, toForm, withCategory, withForm, withMarker } from './soundForm'
import { useListen } from './useListen'
import Waveform from './Waveform'

const useFile = (url: string | undefined) => useQuery({
  queryKey: ['engine-sound-file', url], queryFn: () => loadSound(url ?? ''), enabled: Boolean(url), retry: false, staleTime: Infinity,
})

interface SoundEditorProps {
  clip: SoundClip
  bikes: AdminMotorcycle[]
  onChanged: (changed: boolean) => void
  onCut: (clip: SoundClip, file: AudioBuffer) => void
}

/** Var ljudet börjar och loopas, hur starkt det är och var det kommer ifrån. Själva filen ändras aldrig, bara tiderna. */
export default function SoundEditor({ clip, bikes, onChanged, onCut }: SoundEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const queryClient = useQueryClient()
  /** Det som är ändrat, och versionen det utgick från. null när allt är som sparat. */
  const [draft, setDraft] = useState<{ form: SoundForm; version: number } | null>(null)
  const [problem, setProblem] = useState<{ field: string | null; message: string } | null>(null)
  const [news, setNews] = useState('')
  const sound = useFile(clip.audioUrl)
  const revSound = useFile(clip.rev?.audioUrl)
  const listen = useListen()

  const saved = toForm(clip)
  const form = draft?.form ?? saved
  const changed = isChanged(saved, form)
  useUnsavedChanges(changed)
  useReportChanges(changed, onChanged)

  const change = (values: Partial<SoundForm>) => {
    setNews('')
    setDraft({ form: { ...form, ...values }, version: draft?.version ?? clip.version })
  }
  /** Låter det börjar det om vid skarven med de nya tiderna, så att man hör den medan man drar. */
  const moveMarker = (values: Partial<SoundForm>) => {
    const next = { ...form, ...values }
    const from = next.category === 'EFFECT' || next.start !== form.start ? next.start : beforeSeam(next)
    listen.refresh(() => listen.play(withForm(clip, next), { from }))
    change(values)
  }

  const options = (text: string) => ({
    onMutate: () => {
      listen.stop()
      setProblem(null)
      setNews('')
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries()
      setDraft(null)
      setNews(text)
    },
    onError: (e: Error) => setProblem({
      field: e instanceof AdminApiError ? e.field : null,
      message: e instanceof AdminApiError && e.status === 409 ? t('sounds.changedElsewhere') : e.message,
    }),
  })
  const save = useMutation({
    mutationFn: () => updateSound(clip.id, { ...form, version: draft?.version ?? clip.version }),
    ...options(t('sounds.saved')),
  })
  const replace = useMutation({
    mutationFn: async (file: File) => {
      const buffer = await readSound(file)
      await replaceAudio(clip.id, await toUpload(file, buffer), firstTimes(clip.category, buffer.getChannelData(0), buffer.sampleRate))
    },
    ...options(t('sounds.replaced')),
  })
  const addRev = useMutation({
    mutationFn: async (file: File) => {
      const buffer = await readSound(file)
      const end = Math.floor(buffer.duration * 100) / 100
      await putRev(clip.id, await toUpload(file, buffer), firstSound(buffer.getChannelData(0), buffer.sampleRate), end)
    },
    ...options(t('sounds.revSaved')),
  })
  const removeRev = useMutation({ mutationFn: () => deleteRev(clip.id), ...options(t('sounds.revRemoved')) })
  const remove = useMutation({ mutationFn: () => deleteSound(clip.id), ...options('') })
  const busy = [save, replace, addRev, removeRev, remove].some(({ isPending }) => isPending)

  const askToRemove = async () => {
    const yes = await ask({
      message: bikes.length ? t('sounds.confirmUsed', { bikes: bikes.map(nameWithYear).join(', ') }) : t('sounds.confirm'),
      yes: t('admin:projects.yesDelete'), no: t('admin:common.cancel'), danger: true,
    })
    if (yes) remove.mutate()
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }
  const errorFor = (field: string) => problem?.field === field && <span className="af-error">{problem.message}</span>
  const heard = withForm(clip, form)
  const hasRev = form.category === 'ENGINE'

  return (
    <form className="af" onSubmit={onSubmit}>
      {sound.isPending && <p className="muted">{t('sounds.loadingFile')}</p>}
      {sound.error && <p className="error">{t('sounds.fileMissing', { message: sound.error.message })}</p>}
      {sound.data && (
        <Waveform file={sound.data} markers={loopMarkers(form, sound.data.duration)} position={listen.position}
          labels={form.category === 'EFFECT'
            ? { start: '', loopStart: t('sounds.marker.from'), loopEnd: t('sounds.marker.to') }
            : { start: t('sounds.marker.start'), loopStart: t('sounds.marker.loopStart'), loopEnd: t('sounds.marker.loopEnd') }}
          onMove={(key, seconds) => moveMarker(withMarker(form, key, seconds))} />
      )}
      <span className="af-hint">{t(form.category === 'EFFECT' ? 'sounds.effectHint' : 'sounds.markerHint')}</span>
      <div className="af-inline">
        <button type="button" className="ap-btn primary" disabled={!sound.data}
          onClick={() => (listen.playing ? listen.stop() : listen.play(heard))}>
          {t(listen.playing ? 'edit.stop' : 'edit.listen')}
        </button>
        {form.category !== 'EFFECT' && (
          <button type="button" className="ap-btn" disabled={!sound.data}
            onClick={() => listen.play(heard, { from: beforeSeam(form) })}>
            {t('sounds.listenSeam')}
          </button>
        )}
        {hasRev && clip.rev && (
          <button type="button" className="ap-btn" disabled={!listen.playing} onClick={listen.rev}>{t('sounds.rev')}</button>
        )}
      </div>

      <label className="af-field">
        <span className="af-label">{t('sounds.volume', { percent: Math.round(form.volume * 100) })}</span>
        <input type="range" min={0} max={MAX_VOLUME * 100} value={Math.round(form.volume * 100)} onChange={(e) => {
          const volume = Number(e.target.value) / 100
          listen.setVolume(volume)
          change({ volume })
        }} />
        <span className="af-hint">{t('sounds.volumeHint')}</span>
      </label>

      {hasRev && (
        <fieldset className="sound-rev">
          <legend>{t('sounds.revTitle')}</legend>
          {revSound.data && (
            <Waveform file={revSound.data} markers={revMarkers(form, revSound.data.duration)}
              labels={{ revStart: t('sounds.marker.revStart'), revEnd: t('sounds.marker.revEnd') }}
              onMove={(key, seconds) => moveMarker({ [key]: seconds })} />
          )}
          {revSound.error && <p className="error">{t('sounds.fileMissing', { message: revSound.error.message })}</p>}
          <span className="af-hint">{t('sounds.revHint')}</span>
          <div className="af-inline">
            <FileButton label={t(clip.rev ? 'sounds.replaceRev' : 'sounds.addRev')} busy={addRev.isPending}
              disabled={busy || changed} onFile={addRev.mutate} />
            {clip.rev && (
              <button type="button" className="ap-btn danger" disabled={busy || changed} onClick={() => removeRev.mutate()}>
                {t('sounds.removeRev')}
              </button>
            )}
          </div>
        </fieldset>
      )}

      <Field label={t('sounds.name')} error={errorFor('name')}>
        <TextInput required maxLength={80} value={form.name} onChange={(e) => change({ name: e.target.value })} />
      </Field>
      <Field label={t('sounds.category')} hint={bikes.length ? t('sounds.categoryLocked') : undefined} error={errorFor('category')}>
        <select value={form.category} disabled={bikes.length > 0} onChange={(e) => moveMarker(withCategory(form, e.target.value as SoundCategory))}>
          {CATEGORIES.map((category) => <option key={category} value={category}>{t(`sounds.categories.${category}`)}</option>)}
        </select>
      </Field>
      <PlacementField category={form.category} value={form.placement} onChange={(placement) => change({ placement })} />
      <Field label={t('sounds.credit')} hint={t('sounds.creditHint')} error={errorFor('credit')}>
        <TextInput maxLength={200} value={form.credit} onChange={(e) => change({ credit: e.target.value })} />
      </Field>
      <Field label={t('sounds.source')} error={errorFor('sourceUrl')}>
        <TextInput type="url" maxLength={500} placeholder="https://freesound.org/..." value={form.sourceUrl}
          onChange={(e) => change({ sourceUrl: e.target.value })} />
      </Field>

      {problem && <p className="error" role="alert">{problem.message}</p>}
      <div className="af-inline">
        <button type="submit" className="ap-btn primary" disabled={busy || !changed}>
          {t(save.isPending ? 'admin:edit.saving' : 'sounds.save')}
        </button>
        {draft && (
          <button type="button" className="ap-btn" disabled={busy} onClick={() => { listen.stop(); setProblem(null); setDraft(null) }}>
            {t('sounds.undo')}
          </button>
        )}
        <button type="button" className="ap-btn" disabled={!sound.data || changed} onClick={() => sound.data && onCut(clip, sound.data)}>
          {t('sounds.cutMore')}
        </button>
        <FileButton label={t('sounds.replace')} busy={replace.isPending} disabled={busy || changed} onFile={replace.mutate} />
        <button type="button" className="ap-btn danger" disabled={busy} onClick={() => void askToRemove()}>{t('sounds.remove')}</button>
        <span role="status">{news}</span>
      </div>
      {changed && <span className="af-hint">{t('sounds.saveFirst')}</span>}
    </form>
  )
}
