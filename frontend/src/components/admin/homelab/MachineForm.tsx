import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { AdminApiError } from '../../../api/admin'
import { createMachine, getAdminMachine, listAdminMachines, testMachine, updateMachine } from '../../../api/adminMachines'
import type { AdminMachine, MachineTestResult } from '../../../api/types'
import { ask } from '../../../hooks/ask'
import { forgetUnsavedChanges, isChanged, useUnsavedChanges } from '../../../hooks/useUnsavedChanges'
import MachineViews from '../../homelab/MachineViews'
import { MAX_ON_MAP } from '../../map/topology'
import type { Machine, MachineState } from '../../homelab/machines'
import Sprite from '../../homelab/views/Sprite'
import {
  addressProblems, cleanAddress, type Field, FIELDS, gigabytes, isField, KINDS, type MachineForm as Form, newForm, portNumber,
  type Problem, problems, testedKey, toForm, toInput, withFound, withKind,
} from './machineFields'
import { LIST_PATH, MACHINES_KEY } from './paths'
import { useBarSpace } from './useBarSpace'

const fieldId = (field: Field) => `ahl-${field}`

type Errors = Partial<Record<Field, string>>

interface Tested {
  key: string
  result: MachineTestResult
}

interface MachineFormProps {
  /** Saknas för en ny maskin. */
  machine?: AdminMachine
  /** Hämtar den sparade maskinen igen och börjar om. */
  onReload?: () => void
}

/** Tre steg på samma sida: hitta maskinen, hur den visas och reglerna. */
export default function MachineForm({ machine, onReload }: MachineFormProps) {
  const { t } = useTranslation('admin')
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const isNew = !machine
  const bar = useBarSpace()
  const [saved] = useState(() => (machine ? toForm(machine) : newForm()))
  const [form, setForm] = useState(saved)
  const [errors, setErrors] = useState<Errors>({})
  const [tested, setTested] = useState<Tested | null>(null)
  /** Räknas upp för varje försök som gav fel, så att det första felet får fokus även andra gången. */
  const [failures, setFailures] = useState(0)
  const all = useQuery({ queryKey: MACHINES_KEY, queryFn: listAdminMachines })
  const others = all.data?.filter((m) => m.id !== machine?.id && m.onMap && m.visible).length ?? 0
  const mapFull = form.onMap && form.visible && others >= MAX_ON_MAP
  const dirty = isChanged(saved, form)
  useUnsavedChanges(dirty)

  const set = (change: Partial<Form>) => {
    setForm((current) => ({ ...current, ...change }))
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([field]) => !(field in change))))
  }

  function refuse(next: Errors) {
    setErrors(next)
    setFailures((n) => n + 1)
  }

  useEffect(() => {
    if (failures === 0) return
    const first = FIELDS.find((field) => errors[field])
    const target = document.getElementById(first ? fieldId(first) : 'ahl-problem')
    target?.focus()
    // Bara ett nytt försök flyttar fokus, inte att felen försvinner medan man rättar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [failures])

  /** Serverns meddelanden är på engelska. Fältet avgör vilken text som visas. */
  function fromServer(error: Error): Errors {
    const field = error instanceof AdminApiError && error.status === 400 ? error.field : null
    if (!isField(field)) return {}
    if (field === 'address') return { address: t('homelab.problem.network') }
    if (field === 'port' || field === 'displayName' || field === 'tempWarn') return { [field]: t(`homelab.problem.${field}`) }
    return { [field]: t('homelab.problem.other', { message: error.message }) }
  }

  const save = useMutation({
    mutationFn: async ({ sent, overwrite }: { sent: Form; overwrite?: boolean }) => {
      if (!machine) return createMachine(toInput(sent))
      const version = overwrite ? (await getAdminMachine(machine.id)).version : machine.version
      return updateMachine(machine.id, toInput(sent, version))
    },
    onSuccess: async (next) => {
      forgetUnsavedChanges()
      void queryClient.invalidateQueries({ queryKey: ['homelab'] })
      await queryClient.resetQueries({ queryKey: MACHINES_KEY })
      void navigate(LIST_PATH, { state: { focus: next.id }, viewTransition: true })
    },
    onError: (error: Error) => refuse(fromServer(error)),
  })

  const test = useMutation({
    mutationFn: async (sent: Form): Promise<Tested> => ({
      key: testedKey(sent),
      result: await testMachine({ address: cleanAddress(sent.address), port: portNumber(sent.port) }),
    }),
    onSuccess: (next) => {
      setTested(next)
      const { result } = next
      if (isNew && result.error === null) setForm((current) => (testedKey(current) === next.key ? withFound(current, result) : current))
    },
    onError: (error: Error) => refuse(fromServer(error)),
  })

  const words = (found: Partial<Record<Field, Problem>>): Errors =>
    Object.fromEntries(Object.entries(found).map(([name, problem]) => [name, t(`homelab.problem.${problem}`)]))

  function runTest() {
    if (test.isPending) return
    const found = addressProblems(form)
    if (Object.keys(found).length > 0) return refuse(words(found))
    save.reset()
    test.mutate(form)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (save.isPending) return
    const found = problems(form)
    if (Object.keys(found).length > 0) return refuse(words(found))
    save.mutate({ sent: form })
  }

  async function reload() {
    const yes = await ask({ message: t('homelab.form.confirmReload'), yes: t('homelab.form.reload'), no: t('common.cancel'), danger: true })
    if (!yes) return
    forgetUnsavedChanges()
    onReload?.()
  }

  // Enter i adressen eller porten provar anslutningen i stället för att spara en halv maskin.
  const enterTests = (e: KeyboardEvent) => {
    if (e.key !== 'Enter') return
    e.preventDefault()
    runTest()
  }

  const answer = tested?.key === testedKey(form) ? tested.result : null
  const found = answer && answer.error === null ? answer : null
  const testError = test.error && test.variables && testedKey(test.variables) === testedKey(form) ? test.error : null
  const untested = !found && (isNew || testedKey(form) !== testedKey(saved))
  const conflict = save.error instanceof AdminApiError && save.error.status === 409

  const describe = (field: Field) => ({
    id: fieldId(field),
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${fieldId(field)}-error` : undefined,
  })
  const field = (name: Field, label: string, control: ReactNode) => (
    <div className={errors[name] ? 'af-field has-error' : 'af-field'}>
      <label className="af-label" htmlFor={fieldId(name)}>{label}</label>
      {control}
      {errors[name] && <span className="af-error" id={`${fieldId(name)}-error`} role="alert">{errors[name]}</span>}
    </div>
  )
  const check = (name: 'maySleep' | 'visible' | 'onMap', label: string) => (
    <label className="ahl-switch">
      <input type="checkbox" checked={form[name]} onChange={(e) => set({ [name]: e.target.checked })} {...describe(name)} />
      <span>{label}</span>
    </label>
  )

  const disks = found?.disks ?? []
  const sensors = found?.sensors ?? []

  return (
    <form className="af ahl-form" onSubmit={submit} noValidate>
      <div className="ahl-columns">
        <div className="ahl-steps">
          <section className="admin-card af-fields" aria-labelledby="ahl-step1">
            <h2 id="ahl-step1">{t('homelab.form.find')}</h2>
            <div className="ahl-two">
              {field('address', t('homelab.form.address'), (
                <input {...describe('address')} inputMode="decimal" autoComplete="off" spellCheck={false} value={form.address}
                  placeholder="192.0.2.10" onChange={(e) => set({ address: e.target.value })} onKeyDown={enterTests} />
              ))}
              {field('port', t('homelab.form.port'), (
                <input {...describe('port')} inputMode="numeric" autoComplete="off" value={form.port}
                  onChange={(e) => set({ port: e.target.value })} onKeyDown={enterTests} />
              ))}
            </div>
            <div role="status">
              {found && (
                <p className="ahl-found">
                  <b>{t('homelab.test.contact')}</b>{' '}
                  {t('homelab.test.answers', { cpu: Math.round(found.metrics.cpuPercent), mem: Math.round(found.metrics.memPercent) })}
                  {found.metrics.containersRunning !== null && ` ${t('homelab.test.containers', { count: found.metrics.containersRunning })}`}
                </p>
              )}
              {test.isPending && <p className="muted">{t('homelab.test.running')}</p>}
            </div>
            {answer?.error && <p className="ahl-failed" role="alert">{t(`homelab.test.error.${answer.error}`)}</p>}
            {testError && !errors.address && !errors.port && (
              <p className="ahl-failed" role="alert">{t('homelab.test.failed', { message: testError.message })}</p>
            )}
            {found ? (
              <div className="ahl-two">
                {field('diskMount', t('homelab.form.disk'), (
                  <select {...describe('diskMount')} value={form.diskMount} onChange={(e) => set({ diskMount: e.target.value })}>
                    <option value="">{t('homelab.form.noDisk')}</option>
                    {disks.map((d) => (
                      <option key={d.mount} value={d.mount}>
                        {t('homelab.form.diskOption', { mount: d.mount, size: gigabytes(d.sizeBytes), used: Math.round(d.usedPercent) })}
                      </option>
                    ))}
                    {/* Det sparade finns kvar att välja även om maskinen inte visar det just nu. */}
                    {form.diskMount && !disks.some((d) => d.mount === form.diskMount) && <option value={form.diskMount}>{form.diskMount}</option>}
                  </select>
                ))}
                {field('tempSensor', t('homelab.form.sensor'), (
                  <select {...describe('tempSensor')} value={form.tempSensor} onChange={(e) => set({ tempSensor: e.target.value })}>
                    <option value="">{t('homelab.form.noSensor')}</option>
                    {sensors.map((s) => <option key={s.label} value={s.label}>{`${s.label} (${Math.round(s.tempC)}°)`}</option>)}
                    {form.tempSensor && !sensors.some((s) => s.label === form.tempSensor) && <option value={form.tempSensor}>{form.tempSensor}</option>}
                  </select>
                ))}
              </div>
            ) : (
              <p className="af-hint">
                {form.diskMount || form.tempSensor
                  ? t('homelab.form.keeps', { disk: form.diskMount || '–', sensor: form.tempSensor || '–' })
                  : t('homelab.form.testFirst')}
              </p>
            )}
            <button type="button" className="btn ghost ahl-test" onClick={runTest} aria-disabled={test.isPending}>
              {tested ? t('homelab.test.again') : t('homelab.test.run')}
            </button>
          </section>

          <section className="admin-card af-fields" aria-labelledby="ahl-step2">
            <h2 id="ahl-step2">{t('homelab.form.looks')}</h2>
            <fieldset className="ahl-kinds" id={fieldId('kind')} tabIndex={-1}>
              <legend className="sr-only">{t('homelab.form.kind')}</legend>
              {KINDS.map((kind) => (
                <label key={kind} className="ahl-kind">
                  <input type="radio" name="kind" checked={form.kind === kind} onChange={() => setForm((current) => withKind(current, kind, isNew))} />
                  <span className="ahl-figure"><Sprite kind={kind} mood="calm" /></span>
                  <span>{t(`homelab.kind.${kind}`)}</span>
                </label>
              ))}
            </fieldset>
            {field('displayName', t('homelab.form.name'), (
              <input {...describe('displayName')} maxLength={60} autoComplete="off" value={form.displayName}
                onChange={(e) => set({ displayName: e.target.value })} />
            ))}
            <div className="ahl-two">
              {field('role', t('homelab.form.roleSv'), (
                <input {...describe('role')} maxLength={120} autoComplete="off" value={form.role} onChange={(e) => set({ role: e.target.value })} />
              ))}
              {field('roleEn', t('homelab.form.roleEn'), (
                <input {...describe('roleEn')} maxLength={120} autoComplete="off" lang="en" value={form.roleEn}
                  placeholder={t('homelab.form.roleEnHint')} onChange={(e) => set({ roleEn: e.target.value })} />
              ))}
            </div>
          </section>

          <section className="admin-card af-fields" aria-labelledby="ahl-step3">
            <h2 id="ahl-step3">{t('homelab.form.rules')}</h2>
            <div>
              {check('maySleep', t('homelab.form.maySleep'))}
              {check('visible', t('homelab.form.visible'))}
              {check('onMap', t('homelab.form.onMap'))}
              <div role="status">{mapFull && <p className="ahl-failed">{t('homelab.form.mapFull')}</p>}</div>
            </div>
            {field('tempWarn', t('homelab.form.tempWarn'), (
              <input {...describe('tempWarn')} inputMode="numeric" autoComplete="off" value={form.tempWarn}
                onChange={(e) => set({ tempWarn: e.target.value })} />
            ))}
          </section>
        </div>

        <aside className="ahl-preview" aria-label={t('homelab.form.preview')}>
          <p className="muted">{t('homelab.form.preview')}</p>
          <div inert><MachineViews view="PIXEL" machines={[preview(form, found, machine, t('homelab.form.unnamed'))]} /></div>
        </aside>
      </div>

      {/* Stora meddelanden står ovanför raden, inte i den, så att det alltid finns plats för fälten. */}
      {conflict && (
        <div className="ahl-problem" role="alert" id="ahl-problem" tabIndex={-1}>
          <span className="error">{t('homelab.form.conflict')}</span>
          <button type="button" className="btn ghost" onClick={() => save.mutate({ sent: form, overwrite: true })}>{t('homelab.form.overwrite')}</button>
          <button type="button" className="btn ghost" onClick={() => void reload()}>{t('homelab.form.reload')}</button>
        </div>
      )}
      {save.error && !conflict && Object.keys(errors).length === 0 && (
        <p className="ahl-problem error" role="alert" id="ahl-problem" tabIndex={-1}>
          {save.error instanceof AdminApiError && save.error.field === 'machines'
            ? t('homelab.problem.machines')
            : t('homelab.form.saveFailed', { message: save.error.message })}
        </p>
      )}

      <div className="ahl-bar" ref={bar}>
        {untested && <p className="ahl-untested" role="status"><b>{t('homelab.test.untested')}</b> {t('homelab.test.untestedHint')}</p>}
        <div className="ahl-bar-row">
          <Link viewTransition className="btn ghost" to={LIST_PATH}>{t('common.cancel')}</Link>
          <button type="submit" className="btn primary" disabled={save.isPending || (!isNew && !dirty)}>
            {save.isPending ? t('homelab.form.saving') : t('homelab.form.save')}
          </button>
        </div>
      </div>
    </form>
  )
}

/** Maskinen så som den ser ut med det som står i formuläret, ritad av den riktiga vyn. */
function preview(form: Form, found: Extract<MachineTestResult, { error: null }> | null, machine: AdminMachine | undefined, unnamed: string): Machine {
  const status = machine?.status
  const state: MachineState = found || status?.state === 'ONLINE' ? 'online' : status?.state === 'OFFLINE' ? 'offline' : 'resting'
  const on = state === 'online'
  const sensor = found?.sensors.find((s) => s.label === form.tempSensor)
  const temp = found ? sensor?.tempC ?? null : status?.tempC ?? null
  return {
    id: 'preview',
    name: form.displayName.trim() || unnamed,
    role: form.role,
    kind: form.kind,
    state,
    statusText: state.toUpperCase(),
    tempWarn: Number(form.tempWarn) || Number(newForm().tempWarn),
    cpu: on ? found?.metrics.cpuPercent ?? status?.cpuPercent ?? null : null,
    mem: on ? found?.metrics.memPercent ?? status?.memPercent ?? null : null,
    disk: null,
    temp: on ? temp : null,
    containers: null,
    uptime: null,
  }
}
