import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../../../../api/admin'
import {
  deleteEngineRecording, deleteEngineRev, putEngineRev, replaceEngineAudio, updateEngineRecording,
} from '../../../../api/engineRecordings'
import type { AdminMotorcycle, EngineRecording } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { isChanged, useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import { TextInput } from '../../../form/TextInput'
import { nameWithYear } from '../../../mc/garage/garageText'
import { loadSound } from '../../../mc/room/sound/loadSound'
import { firstSound, MAX_VOLUME, suggestTimes } from './analyse'
import FileButton from './FileButton'
import { readSound } from './readSound'
import { loopMarkers, revMarkers, type SoundForm, toForm, withForm } from './soundForm'
import { useListen } from './useListen'
import Waveform from './Waveform'

/** Så länge före skarven man börjar lyssna. */
const BEFORE_SEAM_S = 2

const useFile = (url: string | undefined) => useQuery({
  queryKey: ['engine-sound-file', url], queryFn: () => loadSound(url ?? ''), enabled: Boolean(url), retry: false, staleTime: Infinity,
})

interface SoundEditorProps {
  recording: EngineRecording
  bikes: AdminMotorcycle[]
}

/** Var ljudet börjar och loopas, hur starkt det är och var det kommer ifrån. Själva filen ändras aldrig, bara tiderna. */
export default function SoundEditor({ recording, bikes }: SoundEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin'])
  const queryClient = useQueryClient()
  /** Det som är ändrat, och versionen det utgick från. null när allt är som sparat. */
  const [draft, setDraft] = useState<{ form: SoundForm; version: number } | null>(null)
  const [problem, setProblem] = useState<{ field: string | null; message: string } | null>(null)
  const [news, setNews] = useState('')
  const sound = useFile(recording.audioUrl)
  const revSound = useFile(recording.rev?.audioUrl)
  const listen = useListen()

  const saved = toForm(recording)
  const form = draft?.form ?? saved
  const changed = isChanged(saved, form)
  useUnsavedChanges(changed)

  const change = (values: Partial<SoundForm>) => {
    setNews('')
    setDraft({ form: { ...form, ...values }, version: draft?.version ?? recording.version })
  }
  /** Det som låter är inte längre det som visas. */
  const moveMarker = (values: Partial<SoundForm>) => {
    listen.stop()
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
    mutationFn: () => updateEngineRecording(recording.id, { ...form, version: draft?.version ?? recording.version }),
    ...options(t('sounds.saved')),
  })
  const replace = useMutation({
    mutationFn: async (file: File) => {
      const buffer = await readSound(file)
      await replaceEngineAudio(recording.id, file, suggestTimes(buffer.getChannelData(0), buffer.sampleRate))
    },
    ...options(t('sounds.replaced')),
  })
  const addRev = useMutation({
    mutationFn: async (file: File) => {
      const buffer = await readSound(file)
      const end = Math.floor(buffer.duration * 100) / 100
      await putEngineRev(recording.id, file, firstSound(buffer.getChannelData(0), buffer.sampleRate), end)
    },
    ...options(t('sounds.revSaved')),
  })
  const removeRev = useMutation({ mutationFn: () => deleteEngineRev(recording.id), ...options(t('sounds.revRemoved')) })
  const remove = useMutation({ mutationFn: () => deleteEngineRecording(recording.id), ...options('') })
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
  const heard = withForm(recording, form)

  return (
    <form className="af" onSubmit={onSubmit}>
      {sound.isPending && <p className="muted">{t('sounds.loadingFile')}</p>}
      {sound.error && <p className="error">{t('sounds.fileMissing', { message: sound.error.message })}</p>}
      {sound.data && (
        <Waveform file={sound.data} markers={loopMarkers(form, sound.data.duration)} position={listen.position}
          labels={{ start: t('sounds.marker.start'), loopStart: t('sounds.marker.loopStart'), loopEnd: t('sounds.marker.loopEnd') }}
          onMove={(key, seconds) => moveMarker({ [key]: seconds })} />
      )}
      <span className="af-hint">{t('sounds.markerHint')}</span>
      <div className="af-inline">
        <button type="button" className="ap-btn primary" disabled={!sound.data}
          onClick={() => (listen.playing ? listen.stop() : listen.play(heard))}>
          {t(listen.playing ? 'edit.stop' : 'edit.listen')}
        </button>
        <button type="button" className="ap-btn" disabled={!sound.data}
          onClick={() => listen.play(heard, Math.max(form.loopStart, form.loopEnd - BEFORE_SEAM_S))}>
          {t('sounds.listenSeam')}
        </button>
        {recording.rev && (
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
          <FileButton label={t(recording.rev ? 'sounds.replaceRev' : 'sounds.addRev')} busy={addRev.isPending}
            disabled={busy || changed} onFile={addRev.mutate} />
          {recording.rev && (
            <button type="button" className="ap-btn danger" disabled={busy || changed} onClick={() => removeRev.mutate()}>
              {t('sounds.removeRev')}
            </button>
          )}
        </div>
      </fieldset>

      <Field label={t('sounds.name')} error={errorFor('name')}>
        <TextInput required maxLength={80} value={form.name} onChange={(e) => change({ name: e.target.value })} />
      </Field>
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
        <FileButton label={t('sounds.replace')} busy={replace.isPending} disabled={busy || changed} onFile={replace.mutate} />
        <button type="button" className="ap-btn danger" disabled={busy} onClick={() => void askToRemove()}>{t('sounds.remove')}</button>
        <span role="status">{news}</span>
      </div>
      {changed && <span className="af-hint">{t('sounds.saveFirst')}</span>}
    </form>
  )
}

function Field({ label, hint, error, children }: { label: string; hint?: string; error: ReactNode; children: ReactNode }) {
  return (
    <label className={error ? 'af-field has-error' : 'af-field'}>
      <span className="af-label">{label}</span>
      {children}
      {hint && <span className="af-hint">{hint}</span>}
      {error}
    </label>
  )
}
