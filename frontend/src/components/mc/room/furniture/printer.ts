import { drawArt } from '../extras/art'
import { type Pen, shade } from '../pen'
import { type FurnitureGroup, stillThing } from './group'

const ORANGE = '#f47b20'
const DARK = '#23293a'
const STEEL = '#aab6c6'
/** Sekunder för en hel utskrift, och hur stor del av dem som skrivaren jobbar. Resten visar den upp det den gjort. */
const CYCLE = 16
const WORKING = 0.82
/** Plattan och dess mitt. */
const BED = { x: 486, y: 126 }

/** Det som skrivs ut, i tur och ordning: en katt, en hoj, en kon och en båt. */
const PRINTS: { color: string; rows: string[] }[] = [
  { color: '#5fd0c5', rows: [
    'a.....a.......', 'aa...aa.....a.', 'aaaaaaa......a', 'a.aaa.a......a', 'aaaaaaa......a', '.aaaaa......a.', '..aaaaaaa..a..',
    '..aaaaaaaaaa..', '..aaaaaaaaa...', '..aa.aa.aaa...', '..aa.aa.aaaa..'] },
  { color: '#4f8fe0', rows: [
    '..........aa....', '..........a.....', '.aaa..aaaaaa....', '..aaaaaaaaa.a...', '....aaaaaa...a..', '.aaa.aaaa..aaa..', 'a...aaaaa.a...a.',
    'a.a.aaaaa.a.a.a.', 'a...a.....a...a.', '.aaa.......aaa..'] },
  { color: '#ff9d4d', rows: [
    '.....aa.....', '.....aa.....', '....aaaa....', '....bbbb....', '...aaaaaa...', '...aaaaaa...', '..bbbbbbbb..', '..aaaaaaaa..', '.aaaaaaaaaa.',
    'aaaaaaaaaaaa'] },
  { color: '#e0457f', rows: [
    '......aa......', '......aa......', '...aaaaaaa....', '...a.a.a.a....', '...a.a.a.a....', '...aaaaaaa...a', 'a..aaaaaaaaaaa', 'aaaaaaaaaaaaa.',
    '.aaaaaaaaaaa..', '..aaaaaaaaa...'] },
]

/** Var i utskriften skrivaren är. done är 0 till 1 medan den jobbar, och 1 när den är klar. */
function progressAt(time: number) {
  const { rows, color } = PRINTS[Math.floor(time / CYCLE) % PRINTS.length]
  const done = Math.min(1, ((time % CYCLE) / CYCLE) / WORKING)
  return { rows, color, done, ready: done === 1, top: BED.y - Math.ceil(rows.length * done) }
}

/** Skrivhuvudet pendlar fram och tillbaka. När allt är klart åker det upp och ställer sig vid sidan. */
function headAt(time: number): { x: number; y: number } {
  const { rows, ready, top } = progressAt(time)
  if (ready) return { x: 499, y: 104 }
  const half = rows[0].length / 2
  return { x: BED.x + Math.sin(time * 5) * half, y: top }
}

function machine(pen: Pen, wood: string) {
  // Bänken med en låda och en hylla för filament.
  pen.box(460, 154, 52, 20, 10, wood)
  pen.rect(463, 138, 22, 13, shade(wood, 0.55))
  for (const [i, color] of ['#5fd0c5', '#e0457f', '#4f8fe0'].entries()) {
    pen.rect(464 + i * 7, 141, 6, 9, color)
    pen.rect(466 + i * 7, 144, 2, 3, DARK)
  }
  pen.rect(488, 138, 21, 13, shade(wood, 0.85))
  pen.rect(495, 143, 7, 2, STEEL)
  // Foten, plattan och stolparna.
  pen.box(465, 134, 42, 5, 6, DARK)
  pen.rect(471, 127, 31, 2, '#59657a')
  pen.rect(471, 127, 31, 1, '#8b98ae')
  pen.rect(467, 88, 3, 41, ORANGE)
  pen.rect(467, 88, 1, 41, '#ff9d4d')
  pen.rect(504, 88, 3, 41, shade(ORANGE, 0.8))
  pen.rect(467, 86, 40, 3, ORANGE)
  pen.rect(467, 86, 40, 1, '#ff9d4d')
  pen.rect(472, 89, 1, 38, '#59657a')
  pen.rect(501, 89, 1, 38, '#59657a')
}

/** Rullen ovanpå. Ekrarna snurrar medan den matar. */
function spool(pen: Pen, color: string, turn: number) {
  pen.rect(486, 82, 2, 4, STEEL)
  pen.disc(487, 80, 7, 5, DARK)
  pen.disc(487, 80, 5, 4, color)
  pen.disc(487, 80, 2, 1, DARK)
  for (let i = 0; i < 3; i++) {
    const angle = turn + (i * 2 * Math.PI) / 3
    pen.rect(487 + Math.cos(angle) * 4, 80 + Math.sin(angle) * 3, 1, 1, '#ffffff')
  }
}

/** Skärmen på foten: en stapel medan den jobbar och en glad gubbe när den är klar. */
function screen(pen: Pen, time: number) {
  const { done, ready } = progressAt(time)
  pen.rect(478, 130, 17, 4, '#0d1b2a')
  if (!ready) {
    pen.rect(479, 131, Math.round(15 * done), 2, '#4ade80')
    return
  }
  if (time % 1 < 0.7) {
    pen.rect(482, 130, 1, 1, '#4ade80')
    pen.rect(490, 130, 1, 1, '#4ade80')
    pen.rect(483, 132, 7, 1, '#4ade80')
  }
}

/** 3D-skrivaren på sin bänk. Den skriver ut en ny sak varje gång, lager för lager. */
export const printer: FurnitureGroup = {
  things({ colors, has }) {
    if (!has('printer')) return []
    return [
      stillThing(151, { x: 458, y: 84, width: 72, height: 74 }, (pen) => machine(pen, colors.wood)),
      {
        y: 151.5,
        draw(pen, { time }) {
          const { rows, color, done, ready, top } = progressAt(time)
          const head = headAt(time)
          spool(pen, color, ready ? 0 : time * 2)
          // Tråden från rullen ner till huvudet.
          for (let i = 0; i < 12; i++) pen.rect(487 + ((head.x - 487) * i) / 12, 85 + ((head.y - 97) * i) / 12, 1, 2, color)
          const layers = Math.ceil(rows.length * done)
          // När den är klar gör utskriften ett litet skutt.
          const hop = ready ? Math.round(Math.abs(Math.sin((time % CYCLE) * 6)) * 2) : 0
          if (layers > 0) {
            const x = BED.x - Math.floor(rows[0].length / 2)
            const shown = rows.slice(-layers)
            drawArt(pen, shown, { a: shade(color, 0.6), b: '#a9b5c6' }, x + 1, BED.y + 1 - layers - hop)
            drawArt(pen, shown, { a: color, b: '#ffffff' }, x, BED.y + 1 - layers - hop)
          }
          pen.rect(469, head.y - 9, 36, 2, STEEL)
          pen.rect(469, head.y - 7, 36, 1, '#59657a')
          pen.rect(head.x - 4, head.y - 12, 8, 8, DARK)
          pen.rect(head.x - 3, head.y - 11, 6, 4, ORANGE)
          pen.rect(head.x - 1, head.y - 4, 2, 2, '#d9b45a')
          if (ready) {
            for (let i = 0; i < 4; i++) {
              if (Math.floor(time * 5 + i) % 4) continue
              pen.rect([474, 498, 478, 495][i], top - [2, 0, -5, -8][i], 1, 1, '#fff6cf')
            }
          }
        },
      },
    ]
  },
  // Skärmen och det varma munstycket syns även i mörkret.
  glow({ has }) {
    return (pen, { time }) => {
      if (!has('printer')) return
      screen(pen, time)
      if (progressAt(time).ready) return
      const { x, y } = headAt(time)
      pen.rect(x - 1, y - 2, 2, 1, '#ffb347')
      if (Math.floor(time * 12) % 3 === 0) pen.rect(x + 1, y - 1, 1, 1, '#fff1b8')
    }
  },
}
