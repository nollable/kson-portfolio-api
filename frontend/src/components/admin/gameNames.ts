// Banorna och hojarna i K-race, med samma id som i tools/k-race/src/tracks.js och bikes.js.
// gameNames.test.ts säger till när spelet har fått en ny.

const TRACKS: Readonly<Record<string, string>> = {
  skogen: 'Skogsrundan',
  taget: 'Grustaget',
  fjallet: 'Kalfjället',
  raggar: 'Raggarrundan',
  manen: 'Månen',
  volt: 'Voltparken',
  hopp: 'Hoppbacken',
  slump: 'Slumpbanan',
}

const BIKES: Readonly<Record<string, string>> = {
  exc: 'KTM 450 EXC',
  crf: 'Honda CRF450R',
  smc: 'KTM 690 SMC',
  gsxr: 'Suzuki GSX-R 1000',
  bandit: 'Suzuki Bandit 1200S',
  gs1000: 'Suzuki GS 1000',
  cafe: 'GS 550 café racer',
  chopper: 'Harley chopper',
  moped: 'Crescent 1260',
}

const nameIn = (names: Readonly<Record<string, string>>) => (id: string) => (Object.hasOwn(names, id) ? names[id] : id)

export const trackName = nameIn(TRACKS)
export const raceBikeName = nameIn(BIKES)
