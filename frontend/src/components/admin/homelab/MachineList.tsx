import { type CSSProperties, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router'
import { deleteMachine, listAdminMachines, orderMachines, updateMachine } from '../../../api/adminMachines'
import type { AdminMachine } from '../../../api/types'
import { ask } from '../../../hooks/ask'
import { percentText, statusClass, tempLevel, tempText } from '../../homelab/machines'
import Sprite, { type SpriteMood } from '../../homelab/views/Sprite'
import AdminError from '../AdminError'
import DragHandle from '../DragHandle'
import RowMenu from '../RowMenu'
import { useDragSort } from '../useDragSort'
import { toForm, toInput } from './machineFields'
import { editPath, MACHINES_KEY } from './paths'
import { MAX_ON_MAP } from '../../map/topology'

const handleId = (id: string) => `ahl-handle-${id}`
const linkId = (id: string) => `ahl-link-${id}`

function move(machines: AdminMachine[], from: number, to: number): AdminMachine[] {
  const next = [...machines]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** Alla maskiner, även de dolda. Ändringar här sparas direkt. */
export default function MachineList() {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const { data, error, isPending } = useQuery({ queryKey: MACHINES_KEY, queryFn: listAdminMachines, retry: false, refetchInterval: 30_000 })
  const [actionError, setActionError] = useState<string | null>(null)
  const [announce, setAnnounce] = useState('')

  // Startsidan och kartan ska visa ändringen direkt, inte efter nästa hämtning.
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: MACHINES_KEY }),
    queryClient.invalidateQueries({ queryKey: ['homelab'] }),
  ])
  const failed = (key: 'orderFailed' | 'hideFailed' | 'deleteFailed') => (e: Error) =>
    setActionError(t(`homelab.list.${key}`, { message: e.message }))

  const saveOrder = useMutation({
    mutationFn: (after: AdminMachine[]) => orderMachines({ ids: after.map((m) => m.id) }),
    onMutate: async (after) => {
      setActionError(null)
      await queryClient.cancelQueries({ queryKey: MACHINES_KEY })
      queryClient.setQueryData(MACHINES_KEY, after)
    },
    onError: failed('orderFailed'),
    onSettled: refresh,
  })
  const toggle = useMutation({
    mutationFn: (m: AdminMachine) => updateMachine(m.id, toInput({ ...toForm(m), visible: !m.visible }, m.version)),
    onMutate: () => setActionError(null),
    onError: failed('hideFailed'),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: (m: AdminMachine) => deleteMachine(m.id),
    onMutate: () => setActionError(null),
    onSuccess: (_, m) => setAnnounce(t('homelab.list.removed', { name: m.displayName })),
    onError: failed('deleteFailed'),
    onSettled: refresh,
  })
  const busy = saveOrder.isPending || toggle.isPending || remove.isPending

  const { listRef, handleProps, rowStyle, draggedIndex } = useDragSort((from, to) => {
    if (!data || busy) return
    const machine = data[from]
    saveOrder.mutate(move(data, from, to))
    setAnnounce(t('homelab.list.moved', { name: machine.displayName, position: to + 1 }))
    // Raden byter plats i sidan och tappar då fokus. Utan det här går det bara att trycka piltangenten en gång.
    window.setTimeout(() => document.getElementById(handleId(machine.id))?.focus({ preventScroll: true }), 50)
  }, busy)

  // Efter att ha sparat kommer man tillbaka till raden man var på.
  const focus = (useLocation().state as { focus?: string } | null)?.focus
  const focused = useRef(false)
  useEffect(() => {
    if (focused.current || !focus || !data) return
    focused.current = true
    document.getElementById(linkId(focus))?.focus()
  }, [focus, data])

  async function confirmDelete(m: AdminMachine) {
    const yes = await ask({
      message: t('homelab.list.confirmDelete', { name: m.displayName }), yes: t('homelab.list.delete'), no: t('common.cancel'), danger: true,
    })
    if (yes) remove.mutate(m)
  }

  if (error && !data) return <AdminError error={error} what={t('homelab.what.machines')} />
  if (isPending) return <p className="muted">{t('homelab.list.loading')}</p>
  if (!data) return null

  return (
    <>
      {actionError && <p className="error" role="alert">{actionError}</p>}
      <span className="sr-only" aria-live="polite">{announce}</span>
      {data.length === 0 ? <p className="muted">{t('homelab.list.empty')}</p> : (
        <ul className={draggedIndex === null ? 'ap-list ahl-list' : 'ap-list ahl-list is-sorting'} ref={listRef}>
          {data.map((m, i) => (
            <Row
              key={m.id}
              machine={m}
              dragged={i === draggedIndex}
              style={rowStyle(i)}
              handle={handleProps(i)}
              busy={busy}
              onToggle={() => toggle.mutate(m)}
              onDelete={() => void confirmDelete(m)}
            />
          ))}
        </ul>
      )}
      {data.filter((m) => m.onMap && m.visible).length > MAX_ON_MAP && <p className="ahl-failed">{t('homelab.list.mapFull')}</p>}
      <p className="muted ahl-note">{t('homelab.list.hint')}</p>
    </>
  )
}

interface RowProps {
  machine: AdminMachine
  dragged: boolean
  style: CSSProperties | undefined
  handle: ReturnType<ReturnType<typeof useDragSort>['handleProps']>
  busy: boolean
  onToggle: () => void
  onDelete: () => void
}

function Row({ machine: m, dragged, style, handle, busy, onToggle, onDelete }: RowProps) {
  const { t, i18n } = useTranslation('admin')
  const navigate = useNavigate()
  const status = m.status
  const state = status === null ? null : status.state === 'ONLINE' ? 'online' : status.state === 'RESTING' ? 'resting' : 'offline'
  const mood: SpriteMood = state === 'online' ? tempLevel(status?.tempC ?? null, m.tempWarn) : state ?? 'resting'

  let detail = t('homelab.list.unread')
  if (state === 'online') detail = `${tempText(status?.tempC ?? null)} · CPU ${percentText(status?.cpuPercent ?? null)}`
  else if (state === 'resting') detail = t('homelab.list.maySleep')
  else if (state === 'offline') {
    detail = status?.lastSeen
      ? t('homelab.list.lastSeen', { when: new Date(status.lastSeen).toLocaleString(i18n.language, { dateStyle: 'medium', timeStyle: 'short' }) })
      : t('homelab.list.neverSeen')
  }

  return (
    <li className={`ap-row ahl-row${dragged ? ' is-dragged' : ''}${m.visible ? '' : ' is-hidden'}`} style={style}>
      <DragHandle id={handleId(m.id)} label={t('homelab.list.move', { name: m.displayName })} handle={handle} />
      <span className="ahl-figure"><Sprite kind={m.kind} mood={mood} /></span>
      <div className="ap-info">
        {/* Länken täcker hela raden, så att man kan trycka var som helst på den. */}
        <Link viewTransition id={linkId(m.id)} className="ahl-name" to={editPath(m.id)}>{m.displayName}</Link>
        <div className="ahl-meta">
          {state && <span className={statusClass(state)}>{state === 'resting' ? t('homelab.list.resting') : state.toUpperCase()}</span>}
          {!m.visible && <span className="badge draft">{t('homelab.list.hidden')}</span>}
          <span>{detail}</span>
        </div>
      </div>
      <Link viewTransition className="ap-btn ahl-edit" to={editPath(m.id)} aria-label={t('homelab.list.editLabel', { name: m.displayName })}>
        {t('homelab.list.edit')}
      </Link>
      <RowMenu label={t('homelab.list.more', { name: m.displayName })} disabled={busy}>
        <button type="button" className="ap-btn" onClick={() => void navigate(editPath(m.id))}>{t('homelab.list.edit')}</button>
        <button type="button" className="ap-btn" onClick={onToggle}>{m.visible ? t('homelab.list.hide') : t('homelab.list.show')}</button>
        <button type="button" className="ap-btn danger" onClick={onDelete}>{t('homelab.list.delete')}</button>
      </RowMenu>
    </li>
  )
}
