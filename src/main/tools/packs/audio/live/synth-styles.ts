import type { Mood } from '../schemas'

type Style = {
  bpm: number
  chords: number[][]
  arp: boolean
  kick: boolean
  bass: boolean
  attack: number
}

// MIDI notes, four chords of four beats each.
export const STYLES: Record<Mood, Style> = {
  calm: {
    bpm: 66,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [48, 52, 55],
      [55, 59, 62],
    ],
    arp: false,
    kick: false,
    bass: false,
    attack: 0.6,
  },
  upbeat: {
    bpm: 112,
    chords: [
      [60, 64, 67],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ],
    arp: true,
    kick: true,
    bass: false,
    attack: 0.05,
  },
  dramatic: {
    bpm: 78,
    chords: [
      [50, 53, 57],
      [46, 50, 53],
      [43, 46, 50],
      [45, 49, 52],
    ],
    arp: false,
    kick: false,
    bass: true,
    attack: 0.3,
  },
}
