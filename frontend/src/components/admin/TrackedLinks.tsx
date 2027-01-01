import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { type FormEvent, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AdminApiError, deleteTrackedLink, listTrackedLinks, saveTrackedLink } from '../../api/admin'
import type { DayVisits, TrackedLink } from '../../api/types'
import {
  LINK_CODE_MAX,
  LINK_CODE_PATTERN,
  type TitleOf,
  clickName,
  clock,
  linkCode,
  linkUrl,
  relativeTime,
  shortDay,
} from './statsView'
import Reveal from '../Reveal'
import { TextInput } from '../form/TextInput'
import { ask } from '../../hooks/ask'
import { useMachineNames } from './useMachineNames'

const KEY = ['admin-links']

const today = () => new Date().toLocaleDateString('sv-SE')

interface Draft {
  company: string
  role: string
  sentOn: string
  /** Kod som skrivits för hand. null betyder att den följer företag och roll. */
  code: string | null
  /** Satt när en befintlig länk redigeras. Koden går då inte att ändra. */
  editing: string | null
}

const EMPTY: Draft = { company: '', role: '', sentOn: today(), code: null, editing: null }

/** Hur många dagar remsan visar som mest. Äldre dagar räknas ändå med i "återkom". */
const STRIP_DAYS = 21
const DAY_MS = 86_400_000

/** "2026-12-13" plus n dagar, räknat i UTC så att sommartid inte flyttar datumet. */
function addDays(day: string, n: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS).toISOString().slice(0, 10)
}

/**
 * En ruta per dag från utskicket (eller när länken skapades) till idag. Fylld ruta = besök den dagen.
 * Besök på flera olika dagar betyder att någon gick tillbaka till sidan, den viktigaste signalen.
 */
function LinkDays({ link }: { link: TrackedLink }) {
  const { t } = useTranslation('admin')
  const end = today()
  const first = link.sentOn ?? link.createdAt.slice(0, 10)
  const span = Math.max(1, Math.round((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`)) / DAY_MS) + 1)
  const shown = Math.min(span, STRIP_DAYS)
  const start = addDays(end, -(shown - 1))
  const byDay = new Map(link.days.map((d: DayVisits) => [d.day, d.visits]))
  const cells = Array.from({ length: shown }, (_, i) => {
    const day = addDays(start, i)
    return { day, visits: byDay.get(day) ?? 0 }
  })
  const distinct = link.days.length
  if (link.visits === 0) return <span className="muted">–</span>
  return (
    <div className="st-ldays">
      <div className="st-ldays-strip" aria-hidden="true">
        {cells.map((c) => (
          <span key={c.day} className={c.visits ? 'on' : undefined}
            title={t('links.dayTitle', { day: shortDay(c.day), count: c.visits })} />
        ))}
      </div>
      <span className={distinct > 1 ? 'st-ldays-back' : 'muted'}>
        {distinct > 1 ? t('links.returned', { count: distinct }) : t('links.oneDay')}
      </span>
    </div>
  )
}

/**
 * Spårbara länkar: skapa en per ansökan, se vilka som öppnats och ta bort de som inte behövs.
 * Listan har en fast höjd och scrollar när den växer.
 */
export default function TrackedLinks({ titleOf, now }: { titleOf: TitleOf; now: number }) {
  const { t } = useTranslation('admin')
  const machineOf = useMachineNames()
  const queryClient = useQueryClient()
  const links = useQuery({ queryKey: KEY, queryFn: listTrackedLinks, retry: false, refetchInterval: 60_000 })
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [copied, setCopied] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  const code = draft.editing ?? draft.code ?? linkCode(draft.company, draft.role)
  const codeValid = code.length > 0 && code.length <= LINK_CODE_MAX && LINK_CODE_PATTERN.test(code)
  const exists = !draft.editing && (links.data ?? []).some((l) => l.code === code)

  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY })

  const save = useMutation({
    mutationFn: () =>
      saveTrackedLink(code, { company: draft.company.trim(), role: draft.role.trim() || null, sentOn: draft.sentOn || null }),
    onSuccess: async () => {
      const saved = code
      setDraft(EMPTY)
      setOpen(false)
      await refresh()
      if (!draft.editing) void copy(saved)
    },
  })

  const remove = useMutation({
    mutationFn: deleteTrackedLink,
    onSuccess: () => {
      setConfirming(null)
      void refresh()
      void queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
    },
  })

  async function copy(c: string) {
    try {
      await navigator.clipboard.writeText(linkUrl(c))
      setCopied(c)
      window.setTimeout(() => setCopied((cur) => (cur === c ? null : cur)), 1800)
    } catch {
      void ask({ message: t('links.copyPrompt'), value: linkUrl(c), yes: t('common.close') })
    }
  }

  function edit(l: TrackedLink) {
    setDraft({ company: l.company ?? '', role: l.role ?? '', sentOn: l.sentOn ?? '', code: null, editing: l.code })
    setOpen(true)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (draft.company.trim() && codeValid) save.mutate()
  }

  const error = save.error instanceof AdminApiError ? save.error.message : save.error ? t('links.saveFailed') : null
  const list = links.data ?? []
  const opened = list.filter((l) => l.visits > 0).length

  return (
    <section className="admin-card">
      <div className="st-links-head">
        <h2>
          {t('links.title')}
          {list.length > 0 && <span className="muted st-links-count"> {t('links.opened', { opened, total: list.length })}</span>}
        </h2>
        <button
          type="button"
          className="inbox-btn"
          onClick={() => {
            setDraft(EMPTY)
            setOpen(!open || draft.editing !== null)
          }}
        >
          {open && !draft.editing ? t('common.close') : t('links.new')}
        </button>
      </div>

      <Reveal open={open}>
        <form className="af st-link-form" onSubmit={submit}>
          <label className="af-field">
            <span className="af-label">{t('links.company')}</span>
            <TextInput
              value={draft.company}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              placeholder="SEB"
              maxLength={100}
              required
              autoFocus
            />
          </label>
          <label className="af-field">
            <span className="af-label">{t('links.role')}</span>
            <TextInput
              value={draft.role}
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
              placeholder="Backend"
              maxLength={100}
            />
          </label>
          <label className="af-field">
            <span className="af-label">{t('links.sent')}</span>
            <input type="date" value={draft.sentOn} onChange={(e) => setDraft({ ...draft, sentOn: e.target.value })} />
          </label>
          <label className="af-field">
            <span className="af-label">{t('links.code')}</span>
            <TextInput
              value={code}
              readOnly={draft.editing !== null}
              onChange={(e) => setDraft({ ...draft, code: e.target.value.toLowerCase() })}
              maxLength={LINK_CODE_MAX}
              spellCheck={false}
            />
          </label>
          <div className="st-link-form-foot">
            <code className="st-link-preview">{codeValid ? linkUrl(code) : t('links.codeRule')}</code>
            {exists && <span className="st-link-warn">{t('links.exists')}</span>}
            {error && <span className="st-link-warn">{error}</span>}
            <div className="inbox-actions">
              {draft.editing && (
                <button type="button" className="inbox-btn" onClick={() => { setDraft(EMPTY); setOpen(false) }}>
                  {t('common.cancel')}
                </button>
              )}
              <button type="submit" className="inbox-btn" disabled={save.isPending || !codeValid || !draft.company.trim()}>
                {draft.editing ? t('common.save') : t('links.createCopy')}
              </button>
            </div>
          </div>
        </form>
      </Reveal>

      {links.error && <p className="muted">{t('links.loadFailed')}</p>}
      {links.isPending && !links.error && <p className="muted">{t('links.loading')}</p>}
      {links.data && list.length === 0 && (
        <p className="muted">{t('links.empty')}</p>
      )}

      {list.length > 0 && (
        <div className="st-links-scroll">
          <table className="st-table st-links-table">
            <thead>
              <tr>
                <th>{t('links.application')}</th>
                <th>{t('links.sent')}</th>
                <th className="num">{t('links.visits')}</th>
                <th>{t('links.latest')}</th>
                <th>{t('links.daysHead')}</th>
                <th>{t('links.city')}</th>
                <th>{t('links.clickedOn')}</th>
                <th aria-label={t('links.actions')} />
              </tr>
            </thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.code} className={l.visits === 0 ? 'st-link-unopened' : undefined}>
                  <td>
                    <strong>{l.company ?? <span className="muted">{t('links.noNote')}</span>}</strong>
                    {l.role && <span className="muted"> · {l.role}</span>}
                    <div><code>{l.code}</code></div>
                  </td>
                  <td>{l.sentOn ? shortDay(l.sentOn) : '–'}</td>
                  <td className="num">{l.visits}</td>
                  <td title={l.lastVisit ? clock(l.lastVisit) : undefined}>
                    {l.lastVisit ? relativeTime(l.lastVisit, now) : <span className="muted">{t('links.notOpened')}</span>}
                  </td>
                  <td><LinkDays link={l} /></td>
                  <td>{l.places.length ? l.places.join(', ') : '–'}</td>
                  <td>
                    {l.clicks.length === 0 ? (
                      <span className="muted">{l.visits ? t('links.nothing') : '–'}</span>
                    ) : (
                      <ul className="st-chips">
                        {l.clicks.map((k) => (
                          <li key={k.label}>
                            {clickName(k.label, titleOf, undefined, machineOf)}{k.count > 1 && <span className="muted"> ×{k.count}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td>
                    <div className="st-link-actions">
                      <button type="button" className="inbox-btn" onClick={() => void copy(l.code)}>
                        {copied === l.code ? t('links.copied') : t('links.copy')}
                      </button>
                      <button type="button" className="inbox-btn" onClick={() => edit(l)}>{t('common.edit')}</button>
                      {confirming === l.code ? (
                        <>
                          <button
                            type="button"
                            className="inbox-btn danger"
                            disabled={remove.isPending}
                            onClick={() => remove.mutate(l.code)}
                          >
                            {t('links.yes')}
                          </button>
                          <button type="button" className="inbox-btn" onClick={() => setConfirming(null)}>{t('links.no')}</button>
                        </>
                      ) : (
                        <button type="button" className="inbox-btn danger" onClick={() => setConfirming(l.code)}>
                          {t('common.remove')}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
