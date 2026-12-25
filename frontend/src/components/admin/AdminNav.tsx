import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { NavLink } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { listContactMessages } from '../../api/admin'
import './admin.css'

/** Flikarna överst på adminsidorna. Inkorgen visar antalet olästa. */
export default function AdminNav() {
  const { t } = useTranslation('admin')
  const { data } = useQuery({
    queryKey: ['contact-messages'],
    queryFn: listContactMessages,
    retry: false,
    staleTime: 60_000,
  })
  const unread = data?.filter((m) => !m.read).length ?? 0

  return (
    <nav className="admin-nav" aria-label="Admin">
      <NavLink to="/admin" end>{t('nav.home')}</NavLink>
      <NavLink to="/admin/stats">{t('nav.stats')}</NavLink>
      <NavLink to="/admin/projects">{t('nav.projects')}</NavLink>
      <NavLink to="/admin/jobs">{t('nav.jobs')}</NavLink>
      <NavLink to="/admin/inbox">
        {t('nav.inbox')}
        {unread > 0 && (
          <span className="inbox-badge" aria-label={t('nav.unread', { count: unread })}>
            {unread}
          </span>
        )}
      </NavLink>
    </nav>
  )
}
