import { expect, it, vi } from 'vitest'
import { asSold, EMPTY_FORM, slugify, toForm, toInput, withLift, withStatus } from './motorcycleForm'
import { adminBike } from './testBikes'

// i18n sätter språket på sidan när den laddas.
vi.hoisted(() => vi.stubGlobal('document', { documentElement: {}, querySelector: () => null }))

const full = adminBike('gs-1000', {
  name: 'Suzuki GS 1000', modelYear: 1982, summary: 'Renoveras', summaryEn: 'Restoring', description: 'Ett\n\nTvå',
  descriptionEn: 'One', status: 'SOLD', acquiredYear: 2015, soldYear: 2019, garageSpot: 'LEFT_2', engineSound: 'FOUR', fuseBox: true, hidden: true,
  engineRecording: {
    id: 'sound', name: 'GS', category: 'ENGINE', placement: null, audioUrl: '/a.mp3', start: 0, startEnd: null, loopStart: 1, loopEnd: 5, volume: 1, rev: null, leave: null, credit: '', sourceUrl: '', version: 0,
  },
  fallbackShape: 'SPORT', specs: [{ label: 'Motor', labelEn: 'Engine', value: '998 cc', valueEn: '' }],
})

it('sends back every field as it was read, with the version', () => {
  const { slug, name, modelYear, summary, summaryEn, description, descriptionEn, status, hidden, acquiredYear, soldYear,
    garageSpot, engineSound, fuseBox, specs, fallbackShape } = full
  expect(toInput(toForm(full), full.version)).toEqual({
    slug, name, modelYear, summary, summaryEn, description, descriptionEn, status, hidden, acquiredYear, soldYear,
    garageSpot, engineSound, engineRecordingId: 'sound', fuseBox, specs, fallbackShape, version: 3,
  })
})

it('sends empty years as null', () => {
  expect(toInput(EMPTY_FORM)).toMatchObject({ modelYear: null, acquiredYear: null, soldYear: null, version: undefined })
})

it('empties the year of sale when the status is changed back', () => {
  expect(withStatus(toForm(full), 'RIDING').soldYear).toBe('')
  expect(withStatus(toForm(full), 'SOLD').soldYear).toBe('2019')
})

it('marks as sold without guessing the year, and leaves the rest alone', () => {
  const bike = adminBike('bandit', { garageSpot: 'LIFT', acquiredYear: 2010, hidden: true })
  expect(asSold(bike)).toEqual({ ...toInput(toForm(bike), 3), status: 'SOLD', soldYear: null })
})

it('puts it on the lift, and back where it stood', () => {
  const form = toForm(adminBike('gs-550', { garageSpot: 'LEFT_2' }))
  const lifted = withLift(form, true, 'LEFT_2')
  expect(lifted.garageSpot).toBe('LIFT')
  expect(withLift(lifted, false, 'LEFT_2')).toEqual(form)
})

it('leaves it without a spot when it is taken down from the lift', () => {
  expect(withLift(toForm(adminBike('gs-1000', { garageSpot: 'LIFT' })), false, 'LIFT').garageSpot).toBeNull()
})

it.each([
  ['Suzuki GS 550', 'suzuki-gs-550'],
  ['  Blå Räser, Ö! ', 'bla-raser-o'],
  [`${'a'.repeat(59)} b`, 'a'.repeat(59)],
])('makes a slug of %j', (name, slug) => {
  expect(slugify(name)).toBe(slug)
})
