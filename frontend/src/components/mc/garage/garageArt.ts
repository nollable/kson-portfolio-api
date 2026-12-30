import { type PixelArt, pixelArt } from '../../decor/pixels'

// Rekvisitan i garaget. Färgerna är fasta och följer inte temat, precis som i hojarnas pixelbilder.
const STEEL = '#aab6c6'
const HANDLE = '#8a5234'
const ORANGE = '#f47b20'
const YELLOW = '#f2c14a'

/** Samma rad flera gånger. */
const rows = (row: string, times: number): string[] => Array.from({ length: times }, () => row)

const WRENCH = pixelArt([
  ...rows('ss..ss', 3), ...rows('ssssss', 2), ...rows('..ss..', 19), ...rows('ssssss', 2), ...rows('ss..ss', 3),
], { s: STEEL })

const SPANNER = pixelArt([
  ...rows('ss.ss', 3), ...rows('sssss', 2), ...rows('.sss.', 14), ...rows('sssss', 4),
], { s: STEEL })

const screwdriver = (handle: string, blade: number) =>
  pixelArt([...rows('hhhh', 11), ...rows('.ss.', blade)], { h: handle, s: STEEL })

const HAMMER = pixelArt([...rows('ssssssssss', 5), ...rows('....hh....', 20)], { s: STEEL, h: HANDLE })

const TAPE = pixelArt(['.ooooo.', ...rows('o.....o', 6), '.ooooo.'], { o: ORANGE })

/** Verktygen på tavlan, med övre vänstra hörnet i (x, y). */
export const TOOLS: { art: PixelArt; x: number; y: number }[] = [
  { art: WRENCH, x: 7, y: 6 },
  { art: SPANNER, x: 20, y: 6 },
  { art: screwdriver('#d8454a', 14), x: 33, y: 6 },
  { art: screwdriver(YELLOW, 10), x: 43, y: 6 },
  { art: HAMMER, x: 54, y: 7 },
  { art: TAPE, x: 68, y: 8 },
]

export const CONE = pixelArt([
  ...rows('......oooo......', 6),
  '....oooooooo....',
  ...rows('....wwwwwwww....', 2),
  '....oooooooo....',
  ...rows('..oooooooooooo..', 4),
  ...rows('oooooooooooooooo', 2),
], { o: ORANGE, w: '#eef4fb' })

/** Den streckade linjen runt den lediga platsen. */
export const FLOOR_MARKS = pixelArt(rows('yyyyyyyyyyyy........'.repeat(5), 2), { y: YELLOW })

/** Saxlyften: skivan överst, sedan benen och foten. */
export const LIFT = pixelArt([
  ...rows('d'.repeat(104), 3),
  ...rows(`${'.'.repeat(20)}lll${'.'.repeat(58)}lll${'.'.repeat(20)}`, 2),
  `${'.'.repeat(20)}${'l'.repeat(64)}${'.'.repeat(20)}`,
  `${'.'.repeat(23)}${'l'.repeat(58)}${'.'.repeat(23)}`,
  ...rows(`${'.'.repeat(10)}${'l'.repeat(84)}${'.'.repeat(10)}`, 2),
], { d: '#5d6c86', l: '#3a465b' })
