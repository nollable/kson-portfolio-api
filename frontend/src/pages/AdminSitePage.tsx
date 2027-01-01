import { type FormEvent, type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../i18n/admin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../api/admin'
import { discardSiteDraft, getSiteDraft, publishSite, restoreSiteVersion, saveSiteDraft } from '../api/adminSite'
import { getPublishedSite } from '../api/client'
import type { SiteDraft } from '../api/types'
import AdminError from '../components/admin/AdminError'
import { clock } from '../components/admin/statsView'
import RowMenu from '../components/admin/RowMenu'
import FoldCard, { type CardStatus } from '../components/admin/site/FoldCard'
import CardGroup from '../components/admin/site/CardGroup'
import FigurePreview from '../components/admin/site/FigurePreview'
import FigureFields from '../components/admin/site/FigureFields'
import GarageFields from '../components/admin/site/GarageFields'
import ListEditor from '../components/admin/site/ListEditor'
import SectionList from '../components/admin/site/SectionList'
import SituationFields from '../components/admin/site/SituationFields'
import ThemeFields from '../components/admin/site/ThemeFields'
import {
  afterChange, type Card, cardGaps, cardOf, changedCards, countGaps, type Done, emptyText, emptyTimelineItem, isDirty, isStandardList,
  listGap, type LoadedDraft, newRow, type SiteForm, situationLines, TEXT_GROUPS, type TextKey, textGap, TIMELINE_PARTS,
  timelineStandards, toForm, toSettings,
} from '../components/admin/site/siteForm'
import { cardSummary } from '../components/admin/site/siteSummary'
import { standardText } from '../components/admin/site/siteTexts'
import TextPair from '../components/admin/site/TextPair'
import Versions from '../components/admin/site/Versions'
import { VERSIONS_KEY } from '../components/admin/site/versionsKey'
import { TextInput } from '../components/form/TextInput'
import { useNow } from '../hooks/useNow'
import { ask } from '../hooks/ask'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { FEATURES } from '../site/features'
import { useOutfit } from '../site/figure'
import { useFigure } from '../components/home/useFigure'
import { type Lists, STANDARD_LISTS } from '../site/lists'
import { applySite } from '../site/site'
import './AdminProjectsPage.css'
import './AdminSitePage.css'

const DRAFT_KEY = ['admin-site']
const PUBLISHED_KEY = ['admin-site-published']

/** Längre texter får ett fält med flera rader. */
const MULTILINE: readonly TextKey[] = ['hero.title', 'hero.lead', 'about.p1', 'about.p2', 'about.p3', 'mc.garage.lead', 'mc.garage.free.text', 'mc.bike.fuse.intro']

interface Change {
  run: () => Promise<SiteDraft>
  done: Done
}

/** Startsidans inställningar och texterna på mc-sidorna: ett utkast som sparas, förhandsvisas och publiceras, och versionerna som varit ute. */
export default function AdminSitePage() {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  // Hämtas bara när sidan öppnas. En hämtning i bakgrunden skulle byta version under det man skriver,
  // och då kan en annan fliks ändringar skrivas över utan 409.
  const draft = useQuery({
    queryKey: DRAFT_KEY,
    queryFn: async (): Promise<LoadedDraft> => ({ draft: await getSiteDraft(), form: 0 }),
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })

  const change = useMutation({
    mutationFn: ({ run }: Change) => run(),
    onSuccess: (next, { done }) => {
      queryClient.setQueryData<LoadedDraft>(DRAFT_KEY, (before) => afterChange(before, next, done))
      if (done !== 'publishedNow') return
      // Startsidan ska visa det nya även om man går dit utan att ladda om.
      applySite(next.settings)
      queryClient.setQueryData(PUBLISHED_KEY, next.settings)
      void queryClient.invalidateQueries({ queryKey: VERSIONS_KEY })
    },
  })

  const reload = () => {
    change.reset()
    void queryClient.resetQueries({ queryKey: DRAFT_KEY })
    void queryClient.invalidateQueries({ queryKey: VERSIONS_KEY })
  }

  const conflict = change.error instanceof AdminApiError && change.error.status === 409

  return (
    <div className="container admin">
      <div className="admin-head">
        <div>
          <h1>{t('site.title')}</h1>
        </div>
      </div>

      {draft.error && <AdminError error={draft.error} what={t('errors.what.site')} />}
      {draft.isPending && <p className="muted">{t('site.loading')}</p>}
      {draft.data && (
        <DraftForm key={draft.data.form} draft={draft.data.draft} busy={change.isPending} error={change.error} done={change.isSuccess ? change.variables.done : null} onChange={change.mutate}>
          {change.error && (
            <div className="af-inline" role="alert">
              <span className="error">{conflict ? t('site.conflict') : t('site.failed', { message: change.error.message })}</span>
              {conflict && <button type="button" className="inbox-btn" onClick={reload}>{t('edit.reload')}</button>}
            </div>
          )}
        </DraftForm>
      )}
    </div>
  )
}

interface DraftFormProps {
  draft: SiteDraft
  busy: boolean
  error: Error | null
  /** Det som senast gick bra. Står i raden längst ner tills något ändras. */
  done: Done | null
  onChange: (change: Change) => void
  /** Felet när något inte gick, ovanför knapparna. */
  children: ReactNode
}

function DraftForm({ draft, busy, error, done, onChange, children }: DraftFormProps) {
  const { t } = useTranslation('admin')
  const { t: site, i18n } = useTranslation()
  const now = useNow(60_000)
  const [form, setForm] = useState(() => toForm(draft.settings))
  const [note, setNote] = useState({ version: draft.version, text: '' })
  const { version, hasDraft } = draft
  // Kommentaren hör till ett utkast. När det har publicerats är fältet tomt igen.
  const comment = note.version === version ? note.text : ''
  const dirty = isDirty(draft.settings, form)
  useUnsavedChanges(dirty)
  const gaps = countGaps(form)
  const changed = changedCards(draft.settings, form)
  const failed = error instanceof AdminApiError ? cardOf(error.field) : undefined
  const status = (card: Card): CardStatus =>
    ({ changed: changed.includes(card), gaps: cardGaps(card, form), error: error && failed === card ? error.message : null })
  const outfit = useOutfit(form.clothes, form.weather, form.theme)
  const figure = useFigure(outfit)
  const summary = (card: Card) => cardSummary(card, form, { t, site, language: i18n.language, now, outfit })
  const card = (name: Card) => ({ icon: name, summary: summary(name), status: status(name) })
  const { data: published } = useQuery({ queryKey: PUBLISHED_KEY, queryFn: getPublishedSite, retry: false })
  const canPublish = hasDraft && !dirty && !busy

  // Uppdaterar från det senaste värdet, så att två ändringar tätt inpå varandra inte tar ut varandra.
  const set = (change: Partial<SiteForm>) => setForm((current) => ({ ...current, ...change }))

  function submit(e: FormEvent) {
    e.preventDefault()
    onChange({ run: () => saveSiteDraft(toSettings(draft.settings, form), version), done: 'saved' })
  }

  async function discard() {
    if (!await ask({ message: t('site.confirmDiscard'), yes: t('site.discardYes'), no: t('common.cancel'), danger: true })) return
    if (hasDraft) onChange({ run: () => discardSiteDraft(version), done: 'discarded' })
    else setForm(toForm(draft.settings))
  }

  async function restore(id: number) {
    const question = { message: t('site.confirmRestore'), yes: t('site.restore'), no: t('common.cancel'), danger: true }
    if ((hasDraft || dirty) && !await ask(question)) return
    onChange({ run: () => restoreSiteVersion(id, version), done: 'restored' })
  }

  const reset = (name: keyof Lists) =>
    isStandardList(name, form) ? null : () => set({ [name]: STANDARD_LISTS[name].map((value) => newRow(value)) })

  const text = (key: TextKey) => (
    <TextPair
      key={key}
      label={t(`site.texts.${key}`)}
      value={form.texts[key]}
      onChange={(value) => setForm((current) => ({ ...current, texts: { ...current.texts, [key]: value } }))}
      gap={textGap(key, form.texts[key])}
      standard={standardText(key)}
      multiline={MULTILINE.includes(key)}
    />
  )

  const textList = (name: 'offline' | 'lines') => (
    <ListEditor
      name={name}
      rows={form[name]}
      summary={summary(name)}
      status={status(name)}
      empty={emptyText}
      onChange={(rows) => set({ [name]: rows })}
      onReset={reset(name)}
    >
      {(value, change, label) => <TextPair label={label} value={value} onChange={change} gap={listGap(value, STANDARD_LISTS[name])} />}
    </ListEditor>
  )

  const canDiscard = hasDraft || dirty
  const savedState = hasDraft ? t('site.draft', { when: draft.updatedAt ? clock(draft.updatedAt) : '' }) : t('site.published')
  const state = dirty ? t('site.unsaved') : done ? t(`site.${done}`) : savedState

  const preview = (path: string, label: string) => (
    <button type="button" className="btn ghost" disabled={dirty} onClick={() => window.open(`${path}?preview=1`, '_blank', 'noopener')}>{label}</button>
  )
  // På datorn står de här i raden, på mobilen i menyn.
  const previews = (
    <>
      {preview('/', t('site.previewButton'))}
      {form.features.mc && preview('/mc', t('site.previewMc'))}
    </>
  )
  const discardButton = (className: string) => (
    <button type="button" className={className} disabled={busy} onClick={discard}>{t('site.discard')}</button>
  )

  return (
    <>
      <form className="af" onSubmit={submit}>
        <CardGroup name="look">
          <FigurePreview form={form} outfit={outfit} figure={figure} />
          <div className="site-cards">
            <FoldCard title={t('site.theme.title')} {...card('theme')}>
              <ThemeFields value={form.theme} onChange={(theme) => set({ theme })} />
            </FoldCard>
            <FoldCard title={t('site.figure.title')} {...card('figure')}>
              <FigureFields
                clothes={form.clothes}
                moves={form.moves}
                weather={form.weather}
                weatherWaits={form.weather && published?.weather?.enabled === false}
                onClothes={(clothes) => set({ clothes })}
                onMoves={(moves) => set({ moves })}
                onWeather={(weather) => set({ weather })}
                onTryMove={figure.play}
              />
            </FoldCard>
            {textList('lines')}
          </div>
        </CardGroup>

        <CardGroup name="texts">
          <div className="site-cards">
            <FoldCard title={t('site.situation.title')} {...card('situation')}>
              <span className="af-hint">{t('site.situation.hint')}</span>
              <SituationFields value={form.situation} onChange={(situation) => set({ situation })} />
              {situationLines(form.situation).map(text)}
            </FoldCard>
            <FoldCard title={t('site.groups.hero')} {...card('hero')}>
              <span className="af-hint">{t('site.standardHint')}</span>
              {TEXT_GROUPS.hero.map(text)}
            </FoldCard>
            <FoldCard title={t('site.groups.about')} {...card('about')}>
              {TEXT_GROUPS.about.map(text)}
            </FoldCard>
            <ListEditor
              name="timeline"
              rows={form.timeline}
              summary={summary('timeline')}
              status={status('timeline')}
              empty={emptyTimelineItem}
              onChange={(timeline) => set({ timeline })}
              onReset={reset('timeline')}
            >
              {(item, change, label) => TIMELINE_PARTS.map((part) => (
                <TextPair
                  key={part}
                  label={`${label}: ${t(`site.lists.${part}`)}`}
                  value={item[part]}
                  onChange={(value) => change({ ...item, [part]: value })}
                  gap={listGap(item[part], timelineStandards(part))}
                  multiline={part === 'text'}
                />
              ))}
            </ListEditor>
            {textList('offline')}
            <FoldCard title={t('site.groups.contact')} {...card('contact')}>
              {TEXT_GROUPS.contact.map(text)}
            </FoldCard>
          </div>
        </CardGroup>

        <CardGroup name="mc">
          <div className="site-cards">
            <FoldCard title={t('site.room.title')} {...card('room')}>
              <GarageFields value={form.garage} onChange={(garage) => set({ garage })} />
            </FoldCard>
            <FoldCard title={t('site.groups.garage')} {...card('garage')}>
              <span className="af-hint">{t('site.ownHeadingHint')}</span>
              {TEXT_GROUPS.garage.map(text)}
            </FoldCard>
            <FoldCard title={t('site.groups.bike')} {...card('bike')}>
              {TEXT_GROUPS.bike.map(text)}
            </FoldCard>
          </div>
        </CardGroup>

        <CardGroup name="layout">
          <div className="site-cards">
            <SectionList sections={form.sections} summary={summary('sections')} status={status('sections')} onChange={(sections) => set({ sections })} />
            <FoldCard title={t('site.featuresTitle')} {...card('features')}>
              <div className="site-features" role="group" aria-label={t('site.featuresTitle')} aria-describedby="site-features-hint">
                {FEATURES.map((name) => (
                  <label key={name} className="af-check">
                    <input type="checkbox" role="switch" checked={form.features[name]} onChange={(e) => set({ features: { ...form.features, [name]: e.target.checked } })} />
                    {t(`site.features.${name}`)}
                  </label>
                ))}
              </div>
              <span className="af-hint" id="site-features-hint">{t('site.featuresHint')}</span>
            </FoldCard>
          </div>
        </CardGroup>

        <section className="admin-card af-fields" aria-label={t('site.comment')}>
          {gaps > 0 && <p className="site-gap">{t('site.englishCount', { count: gaps })}</p>}
          <label className="af-field">
            <span className="af-label">{t('site.comment')}</span>
            <TextInput maxLength={200} value={comment} disabled={!canPublish} onChange={(e) => setNote({ version, text: e.target.value })} />
          </label>
        </section>

        <div className="site-bar" role="group" aria-label={t('site.actions')}>
          {children}
          <div className="site-bar-row">
            <p className="site-bar-status" role="status">
              {state}
              {dirty && <span className="site-bar-wide"> {t('site.unsavedHint')}</span>}
            </p>
            <div className="site-bar-wide">
              {previews}
              {canDiscard && discardButton('btn ghost')}
            </div>
            <div className="site-bar-narrow">
              <RowMenu label={t('site.more')}>
                {previews}
                {canDiscard && discardButton('danger')}
              </RowMenu>
            </div>
            {/* Båda knapparna står kvar på sin plats, så att ett dubbelklick på Spara inte råkar publicera. */}
            {canDiscard && (
              <>
                <button type="submit" className={dirty ? 'btn primary' : 'btn ghost'} disabled={!dirty || busy}>{t('site.save')}</button>
                <button
                  type="button"
                  className={dirty ? 'btn ghost' : 'btn primary'}
                  disabled={!canPublish}
                  onClick={() => onChange({ run: () => publishSite(version, comment), done: 'publishedNow' })}
                >
                  {t('site.publish')}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
      <Versions busy={busy} onRestore={restore} />
    </>
  )
}
