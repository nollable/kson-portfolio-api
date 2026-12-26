import { describe, expect, it } from 'vitest'
import { currentTheme, themeOn, type ThemeName } from './theme'

const at = (iso: string) => new Date(iso).getTime()

describe('the theme of a day', () => {
  it.each<[string, ThemeName]>([
    // Årstidsgränserna
    ['2027-02-28', 'winter'], ['2028-02-29', 'winter'], ['2027-03-01', 'spring'],
    ['2027-05-31', 'spring'], ['2027-06-01', 'summer'],
    ['2027-08-31', 'summer'], ['2027-09-01', 'autumn'],
    ['2027-11-30', 'autumn'], ['2027-12-01', 'winter'],
    // Påskdagen är 28 mars 2027 och 16 april 2028.
    ['2027-03-24', 'spring'], ['2027-03-25', 'easter'], ['2027-03-28', 'easter'], ['2027-03-29', 'easter'], ['2027-03-30', 'spring'],
    ['2028-04-12', 'spring'], ['2028-04-13', 'easter'], ['2028-04-16', 'easter'], ['2028-04-17', 'easter'], ['2028-04-18', 'spring'],
    // Midsommarafton är 25 juni 2027 och 23 juni 2028.
    ['2027-06-24', 'summer'], ['2027-06-25', 'midsummer'], ['2027-06-27', 'midsummer'], ['2027-06-28', 'summer'],
    ['2028-06-22', 'summer'], ['2028-06-23', 'midsummer'], ['2028-06-25', 'midsummer'], ['2028-06-26', 'summer'],
    // Så tidigt och så sent som midsommarafton kan vara: 19 juni 2026 och 25 juni 2032.
    ['2026-06-18', 'summer'], ['2026-06-19', 'midsummer'], ['2026-06-21', 'midsummer'], ['2026-06-22', 'summer'],
    ['2032-06-24', 'summer'], ['2032-06-25', 'midsummer'], ['2032-06-27', 'midsummer'], ['2032-06-28', 'summer'],
    // Halloween
    ['2027-10-24', 'autumn'], ['2027-10-25', 'halloween'], ['2027-10-31', 'halloween'], ['2027-11-01', 'autumn'],
    // Lucia till nyårsdagen
    ['2027-12-12', 'winter'], ['2027-12-13', 'lucia'], ['2027-12-14', 'christmas'], ['2027-12-24', 'christmas'], ['2027-12-30', 'christmas'],
    ['2027-12-31', 'new-year'], ['2028-01-01', 'new-year'], ['2028-01-02', 'winter'],
  ])('%s is %s', (day, theme) => {
    expect(themeOn(day)).toBe(theme)
  })

  it.each([
    ['2024-03-31'], ['2025-04-20'], ['2026-04-05'], ['2029-04-01'], ['2030-04-21'], ['2038-04-25'], ['2049-04-18'],
  ])('Easter Sunday %s is found', (day) => {
    const next = (days: number) => new Date(at(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
    expect([-4, -3, 0, 1, 2].map((days) => themeOn(next(days)))).toEqual(['spring', 'easter', 'easter', 'easter', 'spring'])
  })
})

describe('the current theme', () => {
  const auto = { mode: 'AUTO', name: null } as const

  it('changes at midnight in Sweden, in winter and in summer', () => {
    expect(currentTheme(auto, at('2027-12-30T22:59:59Z'))).toBe('christmas')
    expect(currentTheme(auto, at('2027-12-30T23:00:00Z'))).toBe('new-year')
    expect(currentTheme(auto, at('2027-08-31T21:59:59Z'))).toBe('summer')
    expect(currentTheme(auto, at('2027-08-31T22:00:00Z'))).toBe('autumn')
  })

  it('is the chosen one when it is fixed, whatever the date is', () => {
    expect(currentTheme({ mode: 'FIXED', name: 'lucia' }, at('2027-07-01T10:00:00Z'))).toBe('lucia')
  })

  it('is neutral when that is chosen, and when the name is unknown', () => {
    expect(currentTheme({ mode: 'NEUTRAL', name: null }, at('2027-12-24T10:00:00Z'))).toBeNull()
    expect(currentTheme({ mode: 'FIXED', name: 'disco' }, at('2027-12-24T10:00:00Z'))).toBeNull()
  })
})
