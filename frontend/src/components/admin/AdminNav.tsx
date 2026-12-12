import { NavLink } from 'react-router'
import './admin.css'

/** Flikarna överst på adminsidorna. */
export default function AdminNav() {
  return (
    <nav className="admin-nav" aria-label="Admin">
      <NavLink to="/admin/stats">Statistik</NavLink>
      <NavLink to="/admin/projects">Projekt</NavLink>
    </nav>
  )
}
