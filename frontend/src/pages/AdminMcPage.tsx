import { useTranslation } from 'react-i18next'
import '../i18n/adminMc'
import AdminNav from '../components/admin/AdminNav'

/** Listan över motorcyklarna. Fylls i M5 (docs/PLAN-mc.md). */
export default function AdminMcPage() {
  const { t } = useTranslation('adminMc')
  return (
    <div className="container admin">
      <AdminNav />
      <div className="admin-head">
        <div>
          <span className="eyebrow">Admin</span>
          <h1>{t('list.title')}</h1>
        </div>
      </div>
    </div>
  )
}
