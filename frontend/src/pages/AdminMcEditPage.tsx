import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import '../i18n/adminMc'
import AdminNav from '../components/admin/AdminNav'

/** /admin/mc/new skapar, /admin/mc/:slug ändrar. Formuläret kommer i M5 (docs/PLAN-mc.md). */
export default function AdminMcEditPage() {
  const { t } = useTranslation('adminMc')
  const { slug } = useParams()
  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{slug ? t('edit.editTitle') : t('edit.newTitle')}</h1>
        </div>
        <Link viewTransition className="btn ghost" to="/admin/mc">{t('edit.all')}</Link>
      </div>
    </div>
  )
}
