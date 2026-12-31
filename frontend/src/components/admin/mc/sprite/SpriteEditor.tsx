import { type ChangeEvent, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteSprite, replaceSprite, saveLamp, saveWheels } from '../../../../api/adminMotorcycleMedia'
import type { AdminMotorcycle, Lamp, Wheels } from '../../../../api/types'
import { ask } from '../../../../hooks/ask'
import { isChanged, useUnsavedChanges } from '../../../../hooks/useUnsavedChanges'
import { SPRITE } from '../../../mc/garage/stage'
import { LAMP_SIDES, type LampFields, parseLamp, toFields } from './lamp'
import { pngSize } from './pngSize'
import SpriteStage from './SpriteStage'
import { useTestRoll } from './useTestRoll'
import { parseWheels, toWheelFields, type WheelFields } from './wheels'
import WheelsForm from './WheelsForm'
import './sprite.css'

/** Det som går att placera på bilden, en sak i taget. */
const TOOLS = ['lamp', 'wheels'] as const

interface SpriteEditorProps {
  bike: AdminMotorcycle
}

/** Pixelbilden i garaget och var strålkastaren och hjulen sitter. Bilden sparas direkt, resten med en knapp. */
export default function SpriteEditor({ bike }: SpriteEditorProps) {
  const { t } = useTranslation(['adminMc', 'admin', 'mc'])
  const queryClient = useQueryClient()
  const fileInput = useRef<HTMLInputElement>(null)
  const [dark, setDark] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [news, setNews] = useState('')
  /** Strålkastaren som den är ändrad, eller null när den är som sparad. */
  const [draft, setDraft] = useState<LampFields | null>(null)
  /** Som draft, men för hjulen. */
  const [wheelDraft, setWheelDraft] = useState<WheelFields | null>(null)
  const [tool, setTool] = useState<(typeof TOOLS)[number]>('lamp')
  const { rolling, roll, bikeRef, spokesRef } = useTestRoll()

  const saved = toFields(bike.sprite?.lamp ?? null)
  const fields = draft ?? saved
  const lamp = parseLamp(fields)
  const changed = bike.sprite !== null && isChanged(saved, fields)
  const savedWheels = toWheelFields(bike.sprite?.wheels ?? null)
  const wheelFields = wheelDraft ?? savedWheels
  const wheels = parseWheels(wheelFields)
  const wheelsChanged = bike.sprite !== null && isChanged(savedWheels, wheelFields)
  useUnsavedChanges(changed || wheelsChanged)

  const done = async (text: string, reset: () => void) => {
    await queryClient.invalidateQueries()
    reset()
    setNews(text)
  }
  const resetAll = () => {
    setDraft(null)
    setWheelDraft(null)
  }
  const start = () => {
    setError(null)
    setNews('')
  }
  const failed = (e: Error) => setError(t('sprite.failed', { message: e.message }))

  const upload = useMutation({
    mutationFn: async (file: File) => {
      const size = await pngSize(file)
      if (!size) throw new Error(t('sprite.notPng'))
      if (size.width !== SPRITE.width || size.height !== SPRITE.height) throw new Error(t('sprite.wrongSize', size))
      // En ny bild av samma hoj har oftast strålkastaren på samma ställe.
      await replaceSprite(bike.slug, file, lamp ?? null)
    },
    onMutate: start,
    onSuccess: () => done(t('sprite.uploaded'), resetAll),
    onError: failed,
  })
  const place = useMutation({
    mutationFn: (next: Lamp | null) => saveLamp(bike.slug, next),
    onMutate: start,
    onSuccess: () => done(t('sprite.lampSaved'), () => setDraft(null)),
    onError: failed,
  })
  const placeWheels = useMutation({
    mutationFn: (next: Wheels | null) => saveWheels(bike.slug, next),
    onMutate: start,
    onSuccess: () => done(t('sprite.wheelsSaved'), () => setWheelDraft(null)),
    onError: failed,
  })
  const remove = useMutation({
    mutationFn: () => deleteSprite(bike.slug),
    onMutate: start,
    onSuccess: () => done(t('sprite.removed'), resetAll),
    onError: failed,
  })
  const busy = upload.isPending || place.isPending || placeWheels.isPending || remove.isPending
  const canPlace = bike.sprite !== null && !busy

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Annars händer inget när samma fil väljs igen.
    e.target.value = ''
    if (file) upload.mutate(file)
  }
  const askToRemove = async () => {
    const yes = await ask({
      message: t('sprite.confirm'), yes: t('admin:projects.yesDelete'), no: t('admin:common.cancel'), danger: true,
    })
    if (yes) remove.mutate()
  }

  return (
    <section id="sprite" className="admin-card af mc-media" aria-labelledby="sprite-title">
      <div>
        <h2 id="sprite-title">{t('sprite.title')}</h2>
        <span className="af-hint">{t('sprite.hint')}</span>
      </div>
      <SpriteStage bike={bike} lamp={lamp ?? null} dark={dark}
        onLamp={canPlace && tool === 'lamp' ? (next) => setDraft(toFields(next)) : undefined}
        wheels={wheels ?? null}
        onWheels={canPlace && tool === 'wheels' ? (next) => setWheelDraft(toWheelFields(next)) : undefined}
        rolling={rolling} bikeRef={bikeRef} spokesRef={spokesRef} />
      <div className="af-inline">
        <input ref={fileInput} type="file" accept="image/png" hidden aria-label={t('sprite.upload')} onChange={onFile} />
        <button type="button" className="ap-btn primary" disabled={busy} onClick={() => fileInput.current?.click()}>
          {t(upload.isPending ? 'admin:cv.uploading' : bike.sprite ? 'sprite.replace' : 'sprite.upload')}
        </button>
        {bike.sprite && (
          <>
            <button type="button" className="ap-btn" onClick={() => setDark(!dark)}>
              {t(dark ? 'mc:garage.lampOn' : 'mc:garage.lampOff')}
            </button>
            <button type="button" className="ap-btn" disabled={rolling || wheels === undefined} onClick={() => roll(wheels ?? null)}>
              {t(rolling ? 'sprite.rolling' : 'sprite.roll')}
            </button>
            <button type="button" className="ap-btn danger" disabled={busy} onClick={() => void askToRemove()}>
              {t('sprite.remove')}
            </button>
          </>
        )}
        <span role="status">{news}</span>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      {bike.sprite && (
        <div className="af-inline" role="group" aria-label={t('sprite.tool')}>
          {TOOLS.map((name) => (
            <button key={name} type="button" className={name === tool ? 'ap-btn primary' : 'ap-btn'} aria-pressed={name === tool}
              onClick={() => setTool(name)}>
              {t(`sprite.${name}`)}
            </button>
          ))}
        </div>
      )}
      {bike.sprite && tool === 'wheels' && (
        <WheelsForm fields={wheelFields} wheels={wheels} changed={wheelsChanged} busy={busy} saving={placeWheels.isPending}
          onChange={setWheelDraft} onSave={placeWheels.mutate} />
      )}
      {bike.sprite && tool === 'lamp' && (
        <form className="af" noValidate onSubmit={(e) => {
          e.preventDefault()
          if (lamp !== undefined) place.mutate(lamp)
        }}>
          <div>
            <h3>{t('sprite.lamp')}</h3>
            <span className="af-hint">{t('sprite.lampHint')}</span>
          </div>
          <div className="lamp-fields">
            {LAMP_SIDES.map((side) => (
              <label key={side} className={lamp === undefined ? 'af-field has-error' : 'af-field'}>
                <span className="af-label">{t(`sprite.side.${side}`)}</span>
                <input type="number" inputMode="numeric" min={side === 'w' || side === 'h' ? 1 : 0}
                  max={side === 'x' || side === 'w' ? SPRITE.width : SPRITE.height} value={fields[side]}
                  onChange={(e) => setDraft({ ...fields, [side]: e.target.value })} />
              </label>
            ))}
          </div>
          {lamp === undefined && <span className="af-error" role="alert">{t('sprite.outside')}</span>}
          <div className="af-inline">
            <button type="submit" className="ap-btn primary" disabled={busy || !changed || lamp === undefined}>
              {t(place.isPending ? 'admin:edit.saving' : 'sprite.saveLamp')}
            </button>
            {changed && (
              <button type="button" className="ap-btn" disabled={busy} onClick={() => setDraft(null)}>{t('sprite.undo')}</button>
            )}
            {lamp !== null && (
              <button type="button" className="ap-btn" disabled={busy} onClick={() => setDraft(toFields(null))}>
                {t('sprite.noLamp')}
              </button>
            )}
          </div>
        </form>
      )}
      {!bike.sprite && <p className="muted">{t('sprite.fallback')}</p>}
    </section>
  )
}
