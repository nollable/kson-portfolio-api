import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import '../../i18n/admin'
import { NavLink } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listContactMessages } from '../../api/admin'
import { getAdminStats } from '../../api/stats'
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
  const queryClient = useQueryClient()

  // Den som är inne i admin byter flik snart. Hämta de andra sidornas kod redan nu, så att klicket går direkt.
  useEffect(() => {
    void Promise.allSettled([
      import('../../pages/AdminHomePage'), import('../../pages/AdminStatsPage'), import('../../pages/AdminProjectsPage'),
      import('../../pages/AdminJobsPage'), import('../../pages/AdminJobPage'), import('../../pages/AdminInboxPage'),
      import('../../pages/AdminSitePage'), import('../../pages/AdminMcPage'), import('../../pages/AdminMcEditPage'),
      import('../../pages/AdminMcSoundsPage'),
    ])
  }, [])

  // Statistiken är tyngst, så den börjar hämtas när man pekar på fliken. Samma nyckel som AdminStatsPage.
  const prefetchStats = () => {
    void queryClient.prefetchQuery({ queryKey: ['admin-stats', 30], queryFn: () => getAdminStats(30), staleTime: 30_000 })
  }

  const unread = data?.filter((m) => !m.read).length ?? 0

  return (
    <nav className="admin-nav" aria-label="Admin">
      <NavLink viewTransition to="/admin" end>{t('nav.home')}</NavLink>
      <NavLink viewTransition to="/admin/site">{t('nav.site')}</NavLink>
      <NavLink viewTransition to="/admin/stats" onPointerEnter={prefetchStats} onFocus={prefetchStats}>{t('nav.stats')}</NavLink>
      <NavLink viewTransition to="/admin/projects">{t('nav.projects')}</NavLink>
      <NavLink viewTransition to="/admin/mc">{t('nav.mc')}</NavLink>
      <NavLink viewTransition to="/admin/jobs">{t('nav.jobs')}</NavLink>
      <NavLink viewTransition to="/admin/inbox">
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
