import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { AreaStats } from '../../api/types'
import { installFakeDom } from '../../test/fakeDom'

let view: typeof import('./statsView')

const area = (id: AreaStats['id'], clicks: Record<string, number>): AreaStats => ({
  id, reached: 10, clickers: 5, previousClickers: 3, clicks: Object.entries(clicks).map(([label, count]) => ({ label, count })),
})
const titleOf = (slug: string) => slug.toUpperCase()
const bikeOf = (slug: string) => (slug === 'gs-550' ? 'Suzuki GS 550, 1978' : slug)

beforeAll(async () => {
  installFakeDom()
  await (await import('../../i18n')).default.changeLanguage('sv')
  view = await import('./statsView')
})
afterAll(() => vi.unstubAllGlobals())

describe('the names of the clicks', () => {
  it.each([
    ['fun:garage-bike:gs-550', 'Suzuki GS 550, 1978'],
    ['fun:bike-photo:gs-550', 'Bilder: Suzuki GS 550, 1978'],
    ['fun:secret-2', 'Hittade hemlighet 2'],
    ['nav:projekt', 'Menyn: Projekt'],
    ['nav:mc', 'Menyn: Garaget'],
    ['nav:lang:en', 'Bytte till engelska'],
    ['terminal:whoami', 'Terminalen: whoami'],
    ['project:rental:open', 'RENTAL (öppnad)'],
    ['fun:unknown', 'fun:unknown'],
  ])('%s is %s', (target, name) => {
    expect(view.clickName(target, titleOf, bikeOf)).toBe(name)
  })

  it('have the name of the motorcycle for its page too', () => {
    expect(view.pageName('page:mc:gs-550', titleOf, bikeOf)).toBe('MC: Suzuki GS 550, 1978')
  })
})

describe('the activity', () => {
  it('has one row per project, with what was clicked beside it', () => {
    const items = view.areaItems(area('PROJECTS', { 'project:api:repo': 4, 'project:rental:demo': 3, 'project:rental:open': 2 }), titleOf, bikeOf)
    expect(items.map(({ label, count, detail }) => [label, count, detail])).toEqual([
      ['RENTAL', 5, 'demo 3 · öppnad 2'], ['API', 4, 'repo 4'],
    ])
  })

  it('knows which rows are motorcycles, for the picture', () => {
    const items = view.areaItems(area('GARAGE', { 'fun:garage-bike:gs-550': 3, 'fun:garage-lamp': 2, 'fun:garage-bike': 1 }), titleOf, bikeOf)
    expect(items.map(({ bike }) => bike)).toEqual(['gs-550', undefined, undefined])
  })

  it('finds the most clicked on the whole site', () => {
    const areas = [area('GARAGE', { 'fun:garage-lamp': 2 }), area('CONTACT', { 'contact:cv': 6 }), area('START', {})]
    expect(view.topItem(areas, titleOf, bikeOf)?.label).toBe('CV')
    expect(view.topItem([area('START', {})], titleOf, bikeOf)).toBeNull()
  })
})

describe('the names of the machine clicks', () => {
  const machineOf = (id: string) => (id === 'nas' ? 'Lagringen' : id)

  it.each([
    ['fun:map:nas', 'Kartan: Lagringen'],
    ['fun:unplug:nas', 'Drog ur Lagringen'],
    ['fun:map:gone', 'Kartan: gone'],
    ['fun:unplug:router', 'Drog ur routern'],
    ['fun:map:router', 'Kartan: Router'],
    ['fun:view:machines', 'Bytte maskinvy'],
    ['fun:view:deploys', 'Bytte deployvy'],
  ])('%s is %s', (target, name) => {
    expect(view.clickName(target, titleOf, bikeOf, machineOf)).toBe(name)
  })

  it.each([
    ['sv', 'Överklockade Nya Pi:n', 'Överklockade homelab-pi5'],
    ['en', 'Overclocked Nya Pi:n', 'Overclocked homelab-pi5'],
  ])('name the overclocked machine in %s, or its id when it is gone', async (language, renamed, removed) => {
    const i18n = (await import('../../i18n')).default
    await i18n.changeLanguage(language)
    expect(view.clickName('fun:overclock', titleOf, bikeOf, () => 'Nya Pi:n')).toBe(renamed)
    expect(view.clickName('fun:overclock', titleOf, bikeOf)).toBe(removed)
    await i18n.changeLanguage('sv')
  })
})
