// Garderoben: allt en förare kan ha på sig. Kläderna syns bara, de ändrar inte hur hojen går.
// Nya plagg: lägg till en rad här och rita dem i rider.js under samma id.
export const COLORS = [
  ['Gräddvit', '#fff3dc'], ['Ljusgrå', '#c3c9d6'], ['Grå', '#757d91'], ['Svart', '#2f2b38'], ['Marin', '#2f3a66'], ['Blå', '#2f7fe0'], ['Turkos', '#2fb0a6'],
  ['Grön', '#4a9a50'], ['Gul', '#ffd23e'], ['Orange', '#ff8a2a'], ['Röd', '#ff4a2a'], ['Rosa', '#ff78b0'], ['Lila', '#8a58d0'], ['Brun', '#8a5a36']].map(([name, c]) => ({ name, c }))
const C = Object.fromEntries(COLORS.map((q, i) => [q.name, i]))
export const SKIN = ['#f6cfae', '#e0a77c', '#b0764c', '#74472e']
export const HAIR = ['#5b3a22', '#e3b85c', '#26202c', '#b9532a', '#b9bcc8']

// col: vad de två färgerna gör. hud och har: om ansikte respektive hår syns, så att valen går att visa.
export const PARTS = {
  huvud: { name: 'Huvud', items: [
    { id: 'kross', name: 'Crosshjälm', col: ['Hjälm', 'Skärm'] },
    { id: 'integral', name: 'Integral', col: ['Hjälm', 'Rand'] },
    { id: 'jet', name: 'Öppen hjälm', col: ['Hjälm', 'Rand'], hud: 1 },
    { id: 'potta', name: 'Potta', col: ['Hjälm', 'Glasögon'], hud: 1, har: 1 },
    { id: 'keps', name: 'Keps', col: ['Keps', 'Skärm'], hud: 1, har: 1 },
    { id: 'cowboy', name: 'Cowboy', col: ['Hatt', 'Band'], hud: 1, har: 1 },
    { id: 'svall', name: 'Hårsvall', col: [null, 'Pannband'], hud: 1, har: 1 },
    { id: 'tomte', name: 'Tomteluva', col: ['Luva', 'Mudd'], hud: 1, har: 1 },
    { id: 'viking', name: 'Viking', col: ['Hjälm', 'Horn'], hud: 1, har: 1 },
    { id: 'rymd', name: 'Rymdhjälm', col: ['Hjälm', 'Visir'] },
    { id: 'kon', name: 'Kon', col: ['Kon', 'Rand'], hud: 1, har: 1 },
    { id: 'krona', name: 'Krona', col: ['Krona', 'Stenar'], hud: 1, har: 1 } ] },
  over: { name: 'Överdel', items: [
    { id: 'kross', name: 'Crosströja', col: ['Bål', 'Ärmar'] },
    { id: 'skinn', name: 'Skinnjacka', col: ['Jacka', 'Ränder'] },
    { id: 'vast', name: 'Skinnväst', col: ['Väst', 'Ryggmärke'], hud: 1 },
    { id: 'huv', name: 'Huvtröja', col: ['Tröja', 'Foder'] },
    { id: 'flanell', name: 'Flanell', col: ['Skjorta', 'Rutor'] },
    { id: 'tshirt', name: 'T-shirt', col: ['Tröja', 'Tryck'], hud: 1 },
    { id: 'hawaii', name: 'Hawaii', col: ['Skjorta', 'Blommor'], hud: 1 },
    { id: 'rymd', name: 'Rymddräkt', col: ['Dräkt', 'Detaljer'] } ] },
  under: { name: 'Underdel', items: [
    { id: 'kross', name: 'Crossbyxor', col: ['Byxor', 'Knäskydd'] },
    { id: 'jeans', name: 'Jeans', col: ['Jeans', 'Kängor'] },
    { id: 'skinn', name: 'Skinnbyxor', col: ['Byxor', 'Ränder'] },
    { id: 'arbete', name: 'Arbetsbyxor', col: ['Byxor', 'Knän'] },
    { id: 'mjukis', name: 'Mjukisar', col: ['Byxor', 'Ränder'] },
    { id: 'shorts', name: 'Shorts', col: ['Shorts', 'Skor'], hud: 1 },
    { id: 'kilt', name: 'Kilt', col: ['Kilt', 'Rutor'], hud: 1 },
    { id: 'rymd', name: 'Rymdbyxor', col: ['Byxor', 'Detaljer'] } ] },
}
export const itemOf = (part, id) => PARTS[part].items.find(q => q.id === id)

/** En förare: [plagg, färg, andra färgen] för varje del, sedan hud och hår. */
const look = (huvud, over, under, hud = 0, har = 0) => { const p = ([id, a, b]) => [id, C[a], C[b]]; return { huvud: p(huvud), over: p(over), under: p(under), hud, har } }
export const PRESETS = [
  { name: 'Röda faran', look: look(['kross', 'Svart', 'Röd'], ['kross', 'Röd', 'Svart'], ['kross', 'Svart', 'Röd']) },
  { name: 'Blåa blixten', look: look(['kross', 'Gräddvit', 'Blå'], ['kross', 'Blå', 'Marin'], ['kross', 'Marin', 'Blå']) },
  { name: 'Biker dude', look: look(['potta', 'Svart', 'Svart'], ['vast', 'Svart', 'Röd'], ['jeans', 'Marin', 'Svart'], 0, 0) },
  { name: 'Cowboy', look: look(['cowboy', 'Brun', 'Svart'], ['skinn', 'Svart', 'Gräddvit'], ['jeans', 'Blå', 'Brun'], 0, 1) },
  { name: 'Racer', look: look(['integral', 'Gräddvit', 'Blå'], ['skinn', 'Blå', 'Gräddvit'], ['skinn', 'Blå', 'Gräddvit']) },
  { name: 'Surfer', look: look(['svall', 'Röd', 'Rosa'], ['hawaii', 'Turkos', 'Gul'], ['shorts', 'Orange', 'Gräddvit'], 1, 1) },
  { name: 'Mechanic', look: look(['keps', 'Röd', 'Röd'], ['flanell', 'Röd', 'Svart'], ['arbete', 'Grå', 'Svart'], 0, 0) },
  { name: 'Ragnar Lothbrok', look: look(['viking', 'Ljusgrå', 'Gräddvit'], ['vast', 'Brun', 'Gul'], ['kilt', 'Röd', 'Svart'], 0, 3) },
  { name: 'Rocketman', look: look(['rymd', 'Gräddvit', 'Orange'], ['rymd', 'Gräddvit', 'Orange'], ['rymd', 'Gräddvit', 'Orange']) },
  { name: 'Tomten', look: look(['tomte', 'Röd', 'Gräddvit'], ['huv', 'Röd', 'Gräddvit'], ['mjukis', 'Röd', 'Gräddvit'], 0, 4) },
  { name: 'KONtrollanten', look: look(['kon', 'Orange', 'Gräddvit'], ['tshirt', 'Gul', 'Svart'], ['arbete', 'Orange', 'Grå'], 2, 2) },
  { name: 'Kungen', look: look(['krona', 'Gul', 'Röd'], ['huv', 'Lila', 'Gul'], ['mjukis', 'Lila', 'Gul'], 3, 2) },
]
export const copy = l => ({ ...l, huvud: [...l.huvud], over: [...l.over], under: [...l.under] })
export const same = (a, b) => JSON.stringify(valid(a, a)) === JSON.stringify(valid(b, b))
/** Det som är sparat kan vara gammalt eller trasigt. Allt som inte känns igen tas från reserven. */
export function valid(l, spare) {
  const n = (v, len, d) => Number.isInteger(v) && v >= 0 && v < len ? v : d, o = {}
  for (const k in PARTS) { const p = Array.isArray(l?.[k]) ? l[k] : []; o[k] = itemOf(k, p[0]) ? [p[0], n(p[1], COLORS.length, 0), n(p[2], COLORS.length, 0)] : [...spare[k]] }
  o.hud = n(l?.hud, SKIN.length, spare.hud); o.har = n(l?.har, HAIR.length, spare.har); return o
}
export function randomLook() {
  const r = n => Math.floor(Math.random() * n), o = { hud: r(SKIN.length), har: r(HAIR.length) }
  for (const k in PARTS) { const a = r(COLORS.length); o[k] = [PARTS[k].items[r(PARTS[k].items.length)].id, a, (a + 1 + r(COLORS.length - 1)) % COLORS.length] } return o
}
