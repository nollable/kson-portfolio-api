import { NavLink } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { listContactMessages } from '../../api/admin'
import './admin.css'

/** Flikarna överst på adminsidorna. Inkorgen visar antalet olästa. */
export default function AdminNav() {
  const { data } = useQuery({
    queryKey: ['contact-messages'],
    queryFn: listContactMessages,
    retry: false,
    staleTime: 60_000,
  })
  const unread = data?.filter((m) => !m.read).length ?? 0

  return (
    <nav className="admin-nav" aria-label="Admin">
      <NavLink to="/admin/stats">Statistik</NavLink>
      <NavLink to="/admin/projects">Projekt</NavLink>
      <NavLink to="/admin/inbox">
        Inkorg
        {unread > 0 && (
          <span className="inbox-badge" aria-label={`${unread} olästa`}>
            {unread}
          </span>
        )}
      </NavLink>
    </nav>
  )
}
