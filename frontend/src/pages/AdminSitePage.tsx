import { type FormEvent, type ReactNode, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import '../i18n/admin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError } from '../api/admin'
import { discardSiteDraft, getSiteDraft, listSiteVersions, publishSite, restoreSiteVersion, saveSiteDraft } from '../api/adminSite'
import { getPublishedSite } from '../api/client'
import type { SiteDraft } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { clock } from '../components/admin/statsView'
import FoldCard, { type CardStatus } from '../components/admin/site/FoldCard'
import CardGroup from '../components/admin/site/CardGroup'
import FigurePreview from '../components/admin/site/FigurePreview'
import FigureFields from '../components/admin/site/FigureFields'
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
import { TextInput } from '../components/form/TextInput'
import { useNow } from '../hooks/useNow'
import { useUnsavedChanges } from '../hooks/useUnsavedChanges'
import { FEATURES } from '../site/features'
import { useOutfit } from '../site/figure'
import { type Lists, STANDARD_LISTS } from '../site/lists'
import { playMove } from '../site/moves'
import { applySite } from '../site/site'
import './AdminProjectsPage.css'
import './AdminSitePage.css'

const DRAFT_KEY = ['admin-site']
const PUBLISHED_KEY = ['admin-site-published']
const VERSIONS_KEY = ['admin-site-versions']

/** Längre texter får ett fält med flera rader. */
const MULTILINE: readonly TextKey[] = ['hero.title', 'hero.lead', 'about.p1', 'about.p2', 'about.p3']

interface Change {
  run: () => Promise<SiteDraft>
  done: Done
}

/** Startsidans inställningar: ett utkast som sparas, förhandsvisas och publiceras, och versionerna som varit ute. */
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
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('site.title')}</h1>
        </div>
      </div>

      {draft.error && <AdminError error={draft.error} what={t('errors.what.site')} />}
      {draft.isPending && <p className="muted">{t('site.loading')}</p>}
      {draft.data && (
        <DraftForm key={draft.data.form} draft={draft.data.draft} busy={change.isPending} error={change.error} onChange={change.mutate}>
          {change.error && (
            <div className="af-inline" role="alert">
              <span className="error">{conflict ? t('site.conflict') : t('site.failed', { message: change.error.message })}</span>
              {conflict && <button type="button" className="inbox-btn" onClick={reload}>{t('edit.reload')}</button>}
            </div>
          )}
          {change.isSuccess && <p className="muted" role="status">{t(`site.${change.variables.done}`)}</p>}
        </DraftForm>
      )}
    </div>
  )
}

interface DraftFormProps {
  draft: SiteDraft
  busy: boolean
  error: Error | null
  onChange: (change: Change) => void
  /** Hur det gick, bredvid knapparna. */
  children: ReactNode
}

function DraftForm({ draft, busy, error, onChange, children }: DraftFormProps) {
  const { t } = useTranslation('admin')
  const { t: site, i18n } = useTranslation()
  const figure = useRef<HTMLSpanElement>(null)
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

  function discard() {
    if (!window.confirm(t('site.confirmDiscard'))) return
    if (hasDraft) onChange({ run: () => discardSiteDraft(version), done: 'discarded' })
    else setForm(toForm(draft.settings))
  }

  function restore(id: number) {
    if ((hasDraft || dirty) && !window.confirm(t('site.confirmRestore'))) return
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
                onTryMove={(move) => playMove(figure.current, move)}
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
          <p className="muted">
            {dirty ? t('site.unsaved') : hasDraft ? t('site.draft', { when: draft.updatedAt ? clock(draft.updatedAt) : '' }) : t('site.published')}
          </p>
          {children}
          <div className="af-submit">
            <button type="submit" className="btn primary" disabled={!dirty || busy}>{t('site.save')}</button>
            <button type="button" className="btn ghost" disabled={dirty} onClick={() => window.open('/?preview=1', '_blank', 'noopener')}>
              {t('site.previewButton')}
            </button>
            <button
              type="button"
              className="btn ghost"
              disabled={!canPublish}
              onClick={() => onChange({ run: () => publishSite(version, comment), done: 'publishedNow' })}
            >
              {t('site.publish')}
            </button>
            <button type="button" className="btn ghost" disabled={busy || (!hasDraft && !dirty)} onClick={discard}>{t('site.discard')}</button>
          </div>
        </div>
      </form>
      <Versions busy={busy} onRestore={restore} />
    </>
  )
}

function Versions({ busy, onRestore }: { busy: boolean; onRestore: (id: number) => void }) {
  const { t } = useTranslation('admin')
  const { data, error } = useQuery({ queryKey: VERSIONS_KEY, queryFn: listSiteVersions, retry: false, staleTime: 0 })
  const latest = data?.[0]
  return (
    <div className="site-cards">
      <FoldCard
        title={t('site.versions')}
        icon="versions"
        heading="h2"
        summary={latest && t('site.summary.latest', { id: latest.id, when: clock(latest.publishedAt) })}
      >
        {error && <AdminError error={error} what={t('errors.what.versions')} />}
        {!data && !error && <p className="muted">{t('stats.fetching')}</p>}
        {data?.length === 0 && <p className="muted">{t('site.noVersions')}</p>}
        <ul className="site-versions">
          {data?.map((v, i) => (
            <li key={v.id}>
              <span className="site-version">
                <strong>{t('site.version', { id: v.id })}{i === 0 && <span className="site-current"> · {t('site.current')}</span>}</strong>
                <span className="muted">
                  <time dateTime={v.publishedAt}>{clock(v.publishedAt)}</time>
                  {v.comment && ` · ${v.comment}`}
                </span>
              </span>
              <button type="button" className="inbox-btn" disabled={busy} aria-label={t('site.restoreLabel', { id: v.id })} onClick={() => onRestore(v.id)}>
                {t('site.restore')}
              </button>
            </li>
          ))}
        </ul>
      </FoldCard>
    </div>
  )
}
