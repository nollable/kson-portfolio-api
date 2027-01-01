import { type ReactNode, useEffect, useState } from 'react'
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { AdminApiError } from '../../../api/admin'
import { getSiteDraft, publishSite, saveSiteDraft } from '../../../api/adminSite'
import { getPublishedSite } from '../../../api/client'
import type { HomelabSettings, SiteDraft } from '../../../api/types'
import { ask } from '../../../hooks/ask'
import { useElementWidth } from '../../../hooks/useElementWidth'
import { useHomelab } from '../../../hooks/useHomelab'
import { useNow } from '../../../hooks/useNow'
import { useUptime } from '../../../hooks/useUptime'
import { applySite } from '../../../site/site'
import DeploySection from '../../deploys/DeploySection'
import MachineViews from '../../homelab/MachineViews'
import { toMachines } from '../../homelab/machines'
import { DEPLOY_VIEWS, HOMELAB_VIEWS, readHomelabSettings } from '../../homelab/viewChoice'
import AdminError from '../AdminError'
import { VERSIONS_KEY } from '../site/versionsKey'
import { otherChanges, swedishDay } from './otherChanges'
import { useBarSpace } from './useBarSpace'

const DRAFT_KEY = ['admin-homelab-site']
const PUBLISHED_KEY = ['admin-site-published']
const SAVE_KEY = ['admin-homelab-save']
/** Hela det publicerade, och versionen på det utkast som byggdes på det här. */
const BASE_KEY = ['admin-homelab-base']

interface Base {
  settings: SiteDraft['settings']
  version: number
}

/** Bredden vyn ritas i innan den förminskas. Över 800 px, så att det är datorns utseende som syns. */
const THUMB_WIDTH = 820

/** Vilken vy som gäller. Valet sparas i startsidans utkast och syns för besökarna först när det publiceras. */
export default function LookTab() {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  // Som på startsidans admin: ingen hämtning i bakgrunden, så att versionen inte byts utan att man märker det.
  const draft = useQuery({
    queryKey: DRAFT_KEY,
    queryFn: async () => {
      const next = await getSiteDraft()
      // Utan utkast är svaret hela det publicerade, och bara då går det dolda att jämföra senare.
      if (!next.hasDraft) queryClient.setQueryData<Base>(BASE_KEY, { settings: next.settings, version: next.version })
      return next
    },
    retry: false, staleTime: Infinity, gcTime: 0,
    refetchOnWindowFocus: false, refetchOnReconnect: false,
  })
  if (draft.error && !draft.data) return <AdminError error={draft.error} what={t('errors.what.site')} />
  if (!draft.data) return <p className="muted">{t('site.loading')}</p>
  return <Look draft={draft.data} />
}

function Look({ draft }: { draft: SiteDraft }) {
  const { t } = useTranslation('admin')
  const { t: site } = useTranslation()
  const queryClient = useQueryClient()
  const bar = useBarSpace()
  const [tab, setTab] = useState<'machines' | 'deploys'>('machines')
  /** Det som är valt men kanske inte sparat än. */
  const [picked, setPicked] = useState<Partial<HomelabSettings>>({})
  const look = { ...readHomelabSettings(draft.settings.homelab), ...picked }
  const published = useQuery({ queryKey: PUBLISHED_KEY, queryFn: getPublishedSite, retry: false, gcTime: 0 })
  const now = useNow(60_000)

  const keep = (next: SiteDraft) => queryClient.setQueryData(DRAFT_KEY, next)
  // scope: en sparning i taget, och var och en utgår från versionen den förra gav. Annars blir snabba val 409.
  const save = useMutation({
    mutationKey: SAVE_KEY,
    scope: { id: 'admin-homelab-draft' },
    mutationFn: async (change: Partial<HomelabSettings>) => {
      const current = queryClient.getQueryData<SiteDraft>(DRAFT_KEY) ?? draft
      const homelab = { ...readHomelabSettings(current.settings.homelab), ...change }
      const next = await saveSiteDraft({ ...current.settings, homelab }, current.version)
      // Har någon annan ändrat utkastet emellan stämmer versionen inte, och då gäller basen inte längre.
      queryClient.setQueryData<Base>(BASE_KEY, (base) => (base?.version === current.version ? { ...base, version: next.version } : base))
      keep(next)
    },
    onError: () => setPicked({}),
  })
  const saving = useIsMutating({ mutationKey: SAVE_KEY }) > 0

  const publish = useMutation({
    mutationFn: () => publishSite((queryClient.getQueryData<SiteDraft>(DRAFT_KEY) ?? draft).version, ''),
    onSuccess: (next) => {
      queryClient.setQueryData<Base>(BASE_KEY, { settings: next.settings, version: next.version })
      keep(next)
      setPicked({})
      applySite(next.settings)
      queryClient.setQueryData(PUBLISHED_KEY, next.settings)
      void queryClient.invalidateQueries({ queryKey: VERSIONS_KEY })
    },
  })

  const choose = (change: Partial<HomelabSettings>) => {
    publish.reset()
    setPicked((current) => ({ ...current, ...change }))
    save.mutate(change)
  }

  const base = queryClient.getQueryData<Base>(BASE_KEY)
  const full = base?.version === draft.version ? base.settings : null
  const others = draft.hasDraft && published.data ? otherChanges(draft.settings, full, published.data, swedishDay(new Date(now))) : null
  const unknown = draft.hasDraft && published.isError
  const names = (others?.parts ?? []).map((part) => t(`homelab.look.part.${part}`)).join(', ')
  const warnings = [
    unknown && t('homelab.look.unknown'),
    names && t('homelab.look.others', { parts: names }),
    others?.hidden && t('homelab.look.hidden'),
  ].filter(Boolean).join(' ')
  const error = publish.error ?? save.error
  const conflict = error instanceof AdminApiError && error.status === 409

  // Felet står längst ner. Fokus dit, så att det syns även när man valde högst upp.
  useEffect(() => {
    if (error) document.getElementById('ahl-look-problem')?.focus()
  }, [error])

  async function confirmPublish() {
    if (warnings) {
      const message = `${warnings} ${t('homelab.look.confirm')}`
      if (!await ask({ message, yes: t('site.publish'), no: t('common.cancel') })) return
    }
    publish.mutate()
  }

  const reload = () => {
    save.reset()
    publish.reset()
    setPicked({})
    void queryClient.resetQueries({ queryKey: DRAFT_KEY })
    void published.refetch()
  }

  const state = saving ? t('homelab.look.saving') : publish.isSuccess && !draft.hasDraft ? t('site.publishedNow')
    : draft.hasDraft ? t('homelab.look.draft') : t('site.published')

  return (
    <>
      <div className="ahl-sub" role="group" aria-label={t('homelab.look.which')}>
        {(['machines', 'deploys'] as const).map((name) => (
          <button key={name} type="button" className={name === tab ? 'btn primary' : 'btn ghost'} aria-pressed={name === tab} onClick={() => setTab(name)}>
            {t(`homelab.look.${name}`)}
          </button>
        ))}
      </div>
      {tab === 'machines'
        ? <MachineLooks current={look.view} onChoose={(view) => choose({ view })} />
        : (
          <div className="ahl-looks" role="radiogroup" aria-label={t('homelab.look.deploys')}>
            {DEPLOY_VIEWS.map((view) => (
              <Choice key={view} group="deployView" name={site(`homelab.deployViews.${view}`)} checked={look.deployView === view}
                onChoose={() => choose({ deployView: view })}>
                <DeploySection view={view} />
              </Choice>
            ))}
          </div>
        )}
      <label className="admin-card ahl-switch">
        <input type="checkbox" checked={look.visitorsCanSwitch} onChange={(e) => choose({ visitorsCanSwitch: e.target.checked })} />
        <span>{t('homelab.look.visitors')}</span>
      </label>

      {/* Ovanför raden, inte i den, så att den inte växer över valen. */}
      {error && (
        <div className="ahl-problem" role="alert" id="ahl-look-problem" tabIndex={-1}>
          <span className="error">{conflict ? t('site.conflict') : t('site.failed', { message: error.message })}</span>
          <button type="button" className="btn ghost" onClick={reload}>{t('edit.reload')}</button>
        </div>
      )}
      {warnings && <p className="ahl-untested" role="status">{warnings}</p>}

      <div className="ahl-bar" ref={bar}>
        <div className="ahl-bar-row">
          <span className="ahl-state" role="status">{state}</span>
          <button type="button" className="btn ghost" disabled={saving} onClick={() => window.open('/?preview=1#homelab', '_blank', 'noopener')}>
            {t('site.previewButton')}
          </button>
          <button type="button" className="btn primary" disabled={!draft.hasDraft || saving || publish.isPending || published.isPending}
            onClick={() => void confirmPublish()}>
            {t('site.publish')}
          </button>
        </div>
      </div>
    </>
  )
}

/** Maskinvyerna, med de riktiga maskinerna så som besökarna ser dem. */
function MachineLooks({ current, onChoose }: { current: HomelabSettings['view']; onChoose: (view: HomelabSettings['view']) => void }) {
  const { t } = useTranslation('admin')
  const { t: site } = useTranslation()
  const summary = useHomelab()
  const uptime = useUptime(true)
  const machines = summary.data ? toMachines(summary.data.nodes) : null
  return (
    <div className="ahl-looks" role="radiogroup" aria-label={t('homelab.look.machines')}>
      {HOMELAB_VIEWS.map((view) => (
        <Choice key={view} group="view" name={site(`homelab.views.${view}`)} checked={current === view} onChoose={() => onChoose(view)}>
          {machines ? <MachineViews view={view} machines={machines} uptime={uptime.data} /> : <p className="muted">{site('homelab.loading')}</p>}
        </Choice>
      ))}
    </div>
  )
}

interface ChoiceProps {
  group: string
  name: string
  checked: boolean
  onChoose: () => void
  /** Vyn som förminskas till en bild. */
  children: ReactNode
}

function Choice({ group, name, checked, onChoose, children }: ChoiceProps) {
  const [ref, width] = useElementWidth()
  return (
    <div className="ahl-look">
      {/* Bara en bild: det går varken att trycka eller tabba in i den. */}
      <div className="ahl-thumb" ref={ref} inert aria-hidden="true">
        <div style={{ width: THUMB_WIDTH, transform: `scale(${width / THUMB_WIDTH})` }}>{children}</div>
      </div>
      {/* Etiketten täcker hela kortet, så att man kan trycka på bilden. */}
      <label>
        <input type="radio" name={group} checked={checked} onChange={onChoose} />
        <span>{name}</span>
      </label>
    </div>
  )
}
