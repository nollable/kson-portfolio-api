// Alla hojar och hur de kör. Här finjusterar du känslan.
//   vm     toppfart            pw    kraft             k, cd  fjädring och dämpning
//   trav   fjädringsväg        vikt  1 är normal, högre är trögare att vrida i luften
//   lean   hur mycket föraren orkar flytta hojen       tyre   däcktyp, se GRIP
// Lägena (hip, grip, peg) är pixlar i hojens bild, 120 x 64.
export const BIKES = [
  { id: 'exc', name: 'KTM 450 EXC', text: 'Lätt enduro som går överallt.', snd: 'single',
    vm: 318, pw: 415, k: 74, cd: 8.5, trav: 11, vikt: .95, lean: 1.08, tyre: 'knopp', hip: [47, 21], grip: [67, 6], peg: [52, 50], torso: .35, stand: 1, lamp: [88, 17] },
  { id: 'crf', name: 'Honda CRF450R', text: 'Renodlad crossare. Kung i luften.', snd: 'single',
    vm: 322, pw: 450, k: 80, cd: 10, trav: 13, vikt: .88, lean: 1.2, tyre: 'knopp', hip: [47, 19], grip: [68, 7], peg: [52, 50], torso: .35, stand: 1, lamp: [86, 17] },
  { id: 'smc', name: 'KTM 690 SMC', text: 'Supermoto. Vill helst köra på bakhjulet.', snd: 'single',
    vm: 352, pw: 480, k: 88, cd: 10.5, trav: 10, vikt: 1, lean: 1.1, tyre: 'motard', hip: [50, 13], grip: [73, 7], peg: [54, 47], torso: .35, stand: 1, lamp: [89, 20] },
  { id: 'gsxr', name: 'Suzuki GSX-R 1000', text: 'Galet snabb på asfalt. Hatar lera.', snd: 'four',
    vm: 425, pw: 520, k: 132, cd: 14, trav: 7, vikt: 1.08, lean: .98, tyre: 'vag', hip: [39, 15], grip: [74, 16], peg: [37, 41], torso: .95, stand: 0, lamp: [93, 22] },
  { id: 'bandit', name: 'Suzuki Bandit 1200S', text: 'Snabb och stabil, men tung i hoppen.', snd: 'four',
    vm: 385, pw: 450, k: 112, cd: 13, trav: 8, vikt: 1.25, lean: 1, tyre: 'vag', hip: [40, 14], grip: [63, 13], peg: [42, 45], torso: .5, stand: 0, lamp: [89, 23] },
  { id: 'gs1000', name: 'Suzuki GS 1000', text: 'Gul, tung och går som ett tåg.', snd: 'four',
    vm: 358, pw: 410, k: 100, cd: 11, trav: 8.5, vikt: 1.22, lean: 1, tyre: 'vag', hip: [39, 21], grip: [64, 13], peg: [44, 47], torso: .25, stand: 0, lamp: [83, 18] },
  { id: 'cafe', name: 'GS 550 café racer', text: 'Smidig och lättkörd gammal dam.', snd: 'four',
    vm: 335, pw: 395, k: 94, cd: 11, trav: 8.5, vikt: 1.02, lean: 1.06, tyre: 'vag', hip: [37, 19], grip: [64, 13], peg: [41, 47], torso: .72, stand: 0, lamp: [83, 18] },
  { id: 'chopper', name: 'Harley chopper', text: 'Mycket vrid. Flyger som en tegelsten.', snd: 'vtwin',
    vm: 318, pw: 500, k: 104, cd: 12, trav: 7.5, vikt: 1.5, lean: 1.12, tyre: 'vag', hip: [40, 26], grip: [61, 11], peg: [71, 48], torso: .04, stand: 0, lamp: [82, 18] },
  { id: 'moped', name: 'Crescent 1260', text: 'Farfars moppe. Långsam och oslagbart charmig.', snd: 'tvatakt',
    vm: 226, pw: 430, k: 84, cd: 10, trav: 8, vikt: .95, lean: .78, tyre: 'moped', hip: [43, 19], grip: [53, 15], peg: [58, 54], torso: -.06, stand: 0, lamp: [89, 25] },
]
// Underlag: 0 jord, 1 lera, 2 sten, 3 asfalt, 4 snö, 5 is, 6 måndamm, 7 grus
export const GRIP = {
  knopp: [1.2, .85, .98, .95, 1, .45, 1.1, 1.18],
  motard: [1.06, .6, .96, 1.45, .74, .38, 1.02, 1],
  vag: [1, .54, .9, 1.38, .66, .36, .98, .94],
  moped: [1.04, .62, .92, 1.1, .74, .4, 1, 1],
}
/** Hur stor del av toppfarten däcken klarar på samma underlag. Här avgörs vem som vinner i skogen och vem som vinner på asfalt. */
export const PACE = {
  knopp: [1.06, 1, 1, .9, 1.04, .95, 1.03, 1.06],
  motard: [.95, .84, .9, 1.02, .9, .88, .98, .95],
  vag: [.83, .72, .78, 1.02, .8, .78, .88, .84],
  moped: [1, .9, .92, 1, .95, .9, 1, 1],
}
export const DRAG = [.05, .62, .05, .03, .26, .03, .08, .08]
/** Den man möter. Mopeden möter en annan moped, annars blir det orättvist. */
export const RIVAL = { exc: 'crf', crf: 'exc', smc: 'crf', gsxr: 'bandit', bandit: 'gsxr', gs1000: 'cafe', cafe: 'gs1000', chopper: 'gs1000', moped: 'moped' }
// Hur mycket varje trimsteg ger i [kraft, toppfart]. Harleyn och Banditen har mest att hämta.
export const TRIM = { chopper: [.13, .085], bandit: [.12, .055], gs1000: [.09, .045], cafe: [.09, .05], moped: [.1, .09] }
export const TRIM_STD = [.065, .035]
// Varje val: [namn, vad det gör, värde]. 0 är alltid original.
export const TUNE = [
  { key: 'motor', name: 'Motor', options: [['Original', 'Sval och snäll.', 0], ['Steg 1', 'Mer kraft och fart. Kokar fortare.', 1], ['Steg 2', 'Mest kraft och fart. Kokar lätt.', 2]] },
  { key: 'gear', name: 'Drev', options: [['Kort', 'Drar som en traktor, lägre toppfart.', 2], ['Original', 'Mitt emellan.', 0], ['Långt', 'Högre toppfart, segare iväg.', 1]] },
  { key: 'tyr', name: 'Däck', options: [['Original', 'De som hojen kom med.', 0], ['Grova', 'Biter i jord och lera, sämre på asfalt.', 1], ['Slicks', 'Klistrar på asfalt, hopplösa på allt löst.', 2], ['Dubb', 'Biter i is och snö, glider på asfalt.', 3]] },
  { key: 'sus', name: 'Dämpare', options: [['Mjuka', 'Sväljer stora hopp, gungar i fart.', 2], ['Original', 'Mitt emellan.', 0], ['Hårda', 'Stabila i fart, slår i hoppen.', 1]] },
  { key: 'bal', name: 'Balans', options: [['Bak', 'Lätt att köra på bakhjulet.', 1], ['Original', 'Mitt emellan.', 0], ['Fram', 'Håller framhjulet i backen.', 2]] },
  { key: 'vikt', name: 'Vikt', options: [['Original', 'Stadig.', 0], ['Lättad', 'Vrider fortare i luften, studsar mer.', 1]] },
  { key: 'kyl', name: 'Kylare', options: [['Original', 'Som den är.', 0], ['Stor', 'Turbon räcker längre, lite tyngre.', 1]] },
]
// Vad däcken ändrar per underlag, i samma ordning som GRIP: [grepp som läggs till], [fart gånger]
export const TYRES = {
  1: [[.02, .22, 0, -.15, .12, .02, .05, .04], [1.07, 1.14, 1.04, .9, 1.05, 1, 1.03, 1.07]],
  2: [[-.15, -.15, 0, .3, -.2, -.1, -.05, -.12], [.95, .86, .97, 1.07, .9, .9, .95, .94]],
  3: [[-.03, .05, 0, -.25, .3, .75, 0, 0], [.99, 1.02, .97, .88, 1.13, 1.22, .99, .99]],
}
