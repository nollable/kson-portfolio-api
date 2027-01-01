import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { listAdminMachines } from '../api/adminMachines'
import LookTab from '../components/admin/homelab/LookTab'
import MachineList from '../components/admin/homelab/MachineList'
import { MAX_MACHINES } from '../components/admin/homelab/machineFields'
import { LIST_PATH, LOOK_PATH, MACHINES_KEY, NEW_PATH } from '../components/admin/homelab/paths'
import '../i18n/admin'
import './AdminProjectsPage.css'
import './AdminHomelabPage.css'

/** /admin/homelab: maskinerna, och under ?tab=look hur de och deployerna visas. */
export default function AdminHomelabPage() {
  const { t } = useTranslation('admin')
  const look = useSearchParams()[0].get('tab') === 'look'
  const machines = useQuery({ queryKey: MACHINES_KEY, queryFn: listAdminMachines, retry: false, enabled: !look })
  const full = (machines.data?.length ?? 0) >= MAX_MACHINES

  return (
    <div className="container admin ahl">
      <div className="admin-head">
        <h1>Homelab</h1>
        {!look && !full && <Link viewTransition className="btn primary" to={NEW_PATH}>{t('homelab.add')}</Link>}
      </div>
      {!look && full && <p className="muted">{t('homelab.problem.machines')}</p>}
      <nav className="ahl-tabs" aria-label={t('homelab.tabs')}>
        <Link to={LIST_PATH} replace aria-current={look ? undefined : 'page'}>{t('homelab.tab.machines')}</Link>
        <Link to={LOOK_PATH} replace aria-current={look ? 'page' : undefined}>{t('homelab.tab.look')}</Link>
      </nav>
      {look ? <LookTab /> : <MachineList />}
    </div>
  )
}
