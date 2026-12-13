import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteContactMessage, listContactMessages, setContactMessageRead } from '../api/admin'
import type { ContactMessageItem } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'

const KEY = ['contact-messages']

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' })

/** Kontaktformulärets inkorg. I produktion ligger /admin och /api/admin bakom Cloudflare Access. */
export default function AdminInboxPage() {
  const queryClient = useQueryClient()
  const { data, error, isPending } = useQuery({ queryKey: KEY, queryFn: listContactMessages, retry: false })
  const refresh = () => queryClient.invalidateQueries({ queryKey: KEY })

  const toggleRead = useMutation({
    mutationFn: (m: ContactMessageItem) => setContactMessageRead(m.id, !m.read),
    onSuccess: refresh,
  })
  const remove = useMutation({
    mutationFn: (id: number) => deleteContactMessage(id),
    onSuccess: refresh,
  })
  const busy = toggleRead.isPending || remove.isPending
  const mutationError = toggleRead.error ?? remove.error

  const confirmDelete = (m: ContactMessageItem) => {
    if (window.confirm(`Ta bort meddelandet från ${m.name}? Det går inte att ångra.`)) remove.mutate(m.id)
  }

  const unread = data?.filter((m) => !m.read).length ?? 0

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>Inkorg</h1>
        </div>
        {data && <p className="muted">{`${unread} olästa av ${data.length}`}</p>}
      </div>

      {error && <AdminError error={error} what="hämta meddelandena" />}
      {mutationError && <AdminError error={mutationError} what="spara ändringen" />}
      {isPending && !error && <p className="muted">Hämtar meddelanden...</p>}
      {data && data.length === 0 && <p className="muted">Inga meddelanden än.</p>}

      {data && data.length > 0 && (
        <ul className="inbox">
          {data.map((m) => (
            <li key={m.id} className={`inbox-item${m.read ? '' : ' is-unread'}`}>
              <div className="inbox-head">
                <span className="inbox-subject">{m.subject}</span>
                <time className="inbox-meta" dateTime={m.receivedAt}>
                  {formatTime(m.receivedAt)}
                </time>
              </div>
              <div className="inbox-meta">
                {m.name} · {m.email}
                {m.company !== null && <> · {m.company}</>}
              </div>
              <p className="inbox-body">{m.message}</p>
              <div className="inbox-actions">
                <a className="inbox-btn" href={`mailto:${m.email}?subject=${encodeURIComponent('Re: ' + m.subject)}`}>
                  Svara
                </a>
                <button type="button" className="inbox-btn" disabled={busy} onClick={() => toggleRead.mutate(m)}>
                  {m.read ? 'Markera som oläst' : 'Markera som läst'}
                </button>
                <button type="button" className="inbox-btn danger" disabled={busy} onClick={() => confirmDelete(m)}>
                  Ta bort
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
