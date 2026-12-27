import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import '../i18n/admin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { deleteContactMessage, listContactMessages, setContactMessageRead } from '../api/admin'
import type { ContactMessageItem } from '../api/types'
import AdminError from '../components/admin/AdminError'
import AdminNav from '../components/admin/AdminNav'
import { ask } from '../hooks/ask'

const KEY = ['contact-messages']

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString(i18n.t('locale'), { dateStyle: 'medium', timeStyle: 'short' })

/** Kontaktformulärets inkorg. I produktion ligger /admin och /api/admin bakom Cloudflare Access. */
export default function AdminInboxPage() {
  const { t } = useTranslation('admin')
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

  const confirmDelete = async (m: ContactMessageItem) => {
    const question = { message: t('inbox.confirm', { name: m.name }), yes: t('common.remove'), no: t('common.cancel'), danger: true }
    if (await ask(question)) remove.mutate(m.id)
  }

  const unread = data?.filter((m) => !m.read).length ?? 0

  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('inbox.title')}</h1>
        </div>
        {data && <p className="muted">{t('inbox.summary', { unread, total: data.length })}</p>}
      </div>

      {error && <AdminError error={error} what={t('errors.what.messages')} />}
      {mutationError && <AdminError error={mutationError} what={t('errors.what.saveChange')} />}
      {isPending && !error && <p className="muted">{t('inbox.loading')}</p>}
      {data && data.length === 0 && <p className="muted">{t('inbox.empty')}</p>}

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
                  {t('inbox.reply')}
                </a>
                <button type="button" className="inbox-btn" disabled={busy} onClick={() => toggleRead.mutate(m)}>
                  {m.read ? t('inbox.markUnread') : t('inbox.markRead')}
                </button>
                <button type="button" className="inbox-btn danger" disabled={busy} onClick={() => void confirmDelete(m)}>
                  {t('common.remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
