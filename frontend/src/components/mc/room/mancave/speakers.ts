import { type FurnitureGroup, stillThing, type Thing } from '../furniture/group'
import { ROOM } from '../measures'
import type { Pen } from '../pen'
import { drawNotes } from '../sound/particles'

const SPEAKERS = [814, 1004]

/** pulse är hur många pixlar elementet rör sig utåt i takt med musiken. */
function woofer(pen: Pen, x: number, pulse: number) {
  pen.disc(x + 11, 136, 7 + pulse, 7 + pulse, '#59657a')
  pen.disc(x + 11, 136, 5 + pulse, 5 + pulse, '#1b2230')
  pen.disc(x + 11, 136, 2, 2, '#8593a8')
}

const speaker = (x: number): Thing[] => [
  stillThing(152, { x: x - 1, y: 95, width: 28, height: 62 }, (pen) => {
    pen.frontBox(x, 153, 22, 50, 6, '#2a3347')
    pen.disc(x + 11, 115, 4, 4, '#59657a')
    pen.disc(x + 11, 115, 2, 2, '#141a28')
    woofer(pen, x, 0)
  }),
  {
    y: 152.1,
    draw(pen, { time, music }) {
      const pulse = music?.until === null ? Math.floor(Math.abs(Math.sin(time * 7)) * 1.6) : 0
      if (pulse > 0) woofer(pen, x, pulse)
    },
  },
]

/** En högtalare på var sida om tv:n. */
export const speakers: FurnitureGroup = {
  things: ({ has, colors }) => (has('speakers') ? [...SPEAKERS.flatMap(speaker), {
    // Noterna flyger framför allt.
    y: ROOM.height,
    draw: (pen, { time, music }) => drawNotes(pen, music, time, colors.accent),
  }] : []),
}
