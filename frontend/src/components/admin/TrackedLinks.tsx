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
} from './statsView'

const KEY = ['admin-links']

const today = () => new Date().toLocaleDateString('sv-SE')
const dateFmt = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const shortDate = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00Z`))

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
            title={`${shortDate(c.day)}: ${c.visits} besök`} />
        ))}
      </div>
      <span className={distinct > 1 ? 'st-ldays-back' : 'muted'}>
        {distinct > 1 ? `återkom, ${distinct} dagar` : '1 dag'}
      </span>
    </div>
  )
}

/**
 * Spårbara länkar: skapa en per ansökan, se vilka som öppnats och ta bort de som inte behövs.
 * Listan har en fast höjd och scrollar när den växer.
 */
export default function TrackedLinks({ titleOf, now }: { titleOf: TitleOf; now: number }) {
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
      window.prompt('Kopiera länken:', linkUrl(c))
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

  const error = save.error instanceof AdminApiError ? save.error.message : save.error ? 'Kunde inte spara.' : null
  const list = links.data ?? []
  const opened = list.filter((l) => l.visits > 0).length

  return (
    <section className="admin-card">
      <div className="st-links-head">
        <h2>
          Spårbara länkar
          {list.length > 0 && <span className="muted st-links-count"> {opened} av {list.length} öppnade</span>}
        </h2>
        <button
          type="button"
          className="inbox-btn"
          onClick={() => {
            setDraft(EMPTY)
            setOpen(!open || draft.editing !== null)
          }}
        >
          {open && !draft.editing ? 'Stäng' : 'Ny länk'}
        </button>
      </div>

      {open && (
        <form className="af st-link-form" onSubmit={submit}>
          <label className="af-field">
            <span className="af-label">Företag</span>
            <input
              value={draft.company}
              onChange={(e) => setDraft({ ...draft, company: e.target.value })}
              placeholder="SEB"
              maxLength={100}
              required
              autoFocus
            />
          </label>
          <label className="af-field">
            <span className="af-label">Roll (valfri)</span>
            <input
              value={draft.role}
              onChange={(e) => setDraft({ ...draft, role: e.target.value })}
              placeholder="Backend"
              maxLength={100}
            />
          </label>
          <label className="af-field">
            <span className="af-label">Skickad</span>
            <input type="date" value={draft.sentOn} onChange={(e) => setDraft({ ...draft, sentOn: e.target.value })} />
          </label>
          <label className="af-field">
            <span className="af-label">Kod</span>
            <input
              value={code}
              readOnly={draft.editing !== null}
              onChange={(e) => setDraft({ ...draft, code: e.target.value.toLowerCase() })}
              maxLength={LINK_CODE_MAX}
              spellCheck={false}
            />
          </label>
          <div className="st-link-form-foot">
            <code className="st-link-preview">{codeValid ? linkUrl(code) : 'Koden får bara ha a–z, 0–9 och bindestreck'}</code>
            {exists && <span className="st-link-warn">Koden finns redan. Anteckningen skrivs över.</span>}
            {error && <span className="st-link-warn">{error}</span>}
            <div className="inbox-actions">
              {draft.editing && (
                <button type="button" className="inbox-btn" onClick={() => { setDraft(EMPTY); setOpen(false) }}>
                  Avbryt
                </button>
              )}
              <button type="submit" className="inbox-btn" disabled={save.isPending || !codeValid || !draft.company.trim()}>
                {draft.editing ? 'Spara' : 'Skapa och kopiera'}
              </button>
            </div>
          </div>
        </form>
      )}

      {links.error && <p className="muted">Kunde inte hämta länkarna.</p>}
      {links.isPending && !links.error && <p className="muted">Hämtar länkar...</p>}
      {links.data && list.length === 0 && (
        <p className="muted">Inga länkar än. Skapa en per ansökan med knappen ovan.</p>
      )}

      {list.length > 0 && (
        <div className="st-links-scroll">
          <table className="st-table st-links-table">
            <thead>
              <tr>
                <th>Ansökan</th>
                <th>Skickad</th>
                <th className="num">Besök</th>
                <th>Senast</th>
                <th>Dagar</th>
                <th>Stad</th>
                <th>Klickade på</th>
                <th aria-label="Åtgärder" />
              </tr>
            </thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.code} className={l.visits === 0 ? 'st-link-unopened' : undefined}>
                  <td>
                    <strong>{l.company ?? <span className="muted">utan anteckning</span>}</strong>
                    {l.role && <span className="muted"> · {l.role}</span>}
                    <div><code>{l.code}</code></div>
                  </td>
                  <td>{l.sentOn ? shortDate(l.sentOn) : '–'}</td>
                  <td className="num">{l.visits}</td>
                  <td title={l.lastVisit ? clock(l.lastVisit) : undefined}>
                    {l.lastVisit ? relativeTime(l.lastVisit, now) : <span className="muted">inte öppnad</span>}
                  </td>
                  <td><LinkDays link={l} /></td>
                  <td>{l.places.length ? l.places.join(', ') : '–'}</td>
                  <td>
                    {l.clicks.length === 0 ? (
                      <span className="muted">{l.visits ? 'inget' : '–'}</span>
                    ) : (
                      <ul className="st-chips">
                        {l.clicks.map((k) => (
                          <li key={k.label}>
                            {clickName(k.label, titleOf)}{k.count > 1 && <span className="muted"> ×{k.count}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </td>
                  <td>
                    <div className="st-link-actions">
                      <button type="button" className="inbox-btn" onClick={() => void copy(l.code)}>
                        {copied === l.code ? 'Kopierad!' : 'Kopiera'}
                      </button>
                      <button type="button" className="inbox-btn" onClick={() => edit(l)}>Redigera</button>
                      {confirming === l.code ? (
                        <>
                          <button
                            type="button"
                            className="inbox-btn danger"
                            disabled={remove.isPending}
                            onClick={() => remove.mutate(l.code)}
                          >
                            Ja, ta bort
                          </button>
                          <button type="button" className="inbox-btn" onClick={() => setConfirming(null)}>Nej</button>
                        </>
                      ) : (
                        <button type="button" className="inbox-btn danger" onClick={() => setConfirming(l.code)}>
                          Ta bort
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
