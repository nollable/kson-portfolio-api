import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listContactMessages } from '../../api/admin'
import { getAdminStats } from '../../api/stats'
import '../../i18n/admin'
import NavIcon from './NavIcon'
import { LOOK_PATH } from './homelab/paths'
import './admin.css'
import './AdminLayout.css'

/** Det man tittar på varje dag. Ligger i listen längst ner på mobil. */
const DAILY = ['home', 'stats', 'jobs', 'inbox'] as const
/** Det som ändrar sajten. Ligger under Mer på mobil. */
const SITE = ['site', 'projects', 'mc', 'homelab'] as const
type Page = (typeof DAILY)[number] | (typeof SITE)[number]

const PATHS: Record<Page, string> = {
  home: '/admin',
  stats: '/admin/stats',
  jobs: '/admin/jobs',
  inbox: '/admin/inbox',
  site: '/admin/site',
  projects: '/admin/projects',
  mc: '/admin/mc',
  homelab: '/admin/homelab',
}

/** Ramen runt adminsidorna: en meny till vänster på stora skärmar, och en list längst ner på små. */
export default function AdminLayout() {
  const { t, i18n } = useTranslation('admin')
  const { data } = useQuery({
    queryKey: ['contact-messages'],
    queryFn: listContactMessages,
    retry: false,
    staleTime: 60_000,
  })
  const unread = data?.filter((m) => !m.read).length ?? 0
  const queryClient = useQueryClient()

  // Den som är inne i admin byter sida snart. Hämta de andra sidornas kod redan nu, så att klicket går direkt.
  useEffect(() => {
    void Promise.allSettled([
      import('../../pages/AdminHomePage'), import('../../pages/AdminStatsPage'), import('../../pages/AdminProjectsPage'),
      import('../../pages/AdminJobsPage'), import('../../pages/AdminJobPage'), import('../../pages/AdminInboxPage'),
      import('../../pages/AdminSitePage'), import('../../pages/AdminMcPage'), import('../../pages/AdminMcEditPage'),
      import('../../pages/AdminMcSoundsPage'), import('../../pages/AdminHomelabPage'), import('../../pages/AdminHomelabEditPage'),
    ])
  }, [])

  // Statistiken är tyngst, så den börjar hämtas när man pekar på den. Samma nyckel som AdminStatsPage.
  const prefetchStats = () => {
    void queryClient.prefetchQuery({ queryKey: ['admin-stats', 30], queryFn: () => getAdminStats(30), staleTime: 30_000 })
  }

  const link = (page: Page) => (
    <NavLink
      key={page}
      viewTransition
      to={PATHS[page]}
      end={page === 'home'}
      className="adm-link"
      onPointerEnter={page === 'stats' ? prefetchStats : undefined}
      onFocus={page === 'stats' ? prefetchStats : undefined}
    >
      <NavIcon name={page} />
      <span>{t(`nav.${page}`)}</span>
      {page === 'inbox' && unread > 0 && <span className="inbox-badge" aria-label={t('nav.unread', { count: unread })}>{unread}</span>}
    </NavLink>
  )

  const other = i18n.language === 'sv' ? 'en' : 'sv'
  const language = (
    <button type="button" className="adm-link" lang={other} onClick={() => void i18n.changeLanguage(other)}>
      <NavIcon name="language" />
      <span>{other === 'sv' ? 'Svenska' : 'English'}</span>
    </button>
  )
  const visit = (
    <Link viewTransition to="/" className="adm-link">
      <NavIcon name="visit" />
      <span>{t('nav.visit')}</span>
    </Link>
  )

  return (
    <div className="adm">
      <nav className="adm-side" aria-label={t('nav.label')}>
        <p className="adm-brand">kson.nu<span>_</span></p>
        {DAILY.map(link)}
        <p className="adm-heading">{t('nav.content')}</p>
        {SITE.map(link)}
        <div className="adm-side-end">{visit}{language}</div>
      </nav>
      <div className="adm-page"><Outlet /></div>
      <nav className="adm-bottom" aria-label={t('nav.label')}>
        {DAILY.map(link)}
        <More>
          {SITE.map(link)}
          {/* Direkt till utseendet, så att ett byte av vy går på få tryck på mobilen. */}
          <Link viewTransition to={LOOK_PATH} className="adm-link adm-sub">{t('nav.homelabLook')}</Link>
          {visit}{language}
        </More>
      </nav>
    </div>
  )
}

/** Resten av menyn på mobil. Stängs när man väljer något, trycker utanför eller trycker Escape. */
function More({ children }: { children: ReactNode }) {
  const { t } = useTranslation('admin')
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const here = SITE.some((page) => pathname.startsWith(PATHS[page]))

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !open) return
    setOpen(false)
    button.current?.focus()
  }

  return (
    <div className="adm-more" ref={root} onKeyDown={onKeyDown}>
      <button type="button" ref={button} className={here ? 'adm-link active' : 'adm-link'} aria-expanded={open} onClick={() => setOpen(!open)}>
        <NavIcon name="more" />
        <span>{t('nav.more')}</span>
      </button>
      {open && <div className="adm-sheet" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  )
}
