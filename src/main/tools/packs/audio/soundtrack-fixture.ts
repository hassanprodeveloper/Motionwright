/** A small valid score (8 s at 120 bpm) shared by the soundtrack tests. */
export const demoScore = {
  bpm: 120,
  bars: 4,
  seed: 3,
  tracks: [
    { kind: 'kick', pattern: 'x...x...x...x...' },
    { kind: 'snare', pattern: '....X.......X...', delay: { time: 0.5 } },
    { kind: 'hat', pattern: 'x.x.x.x.x.x.x.x.', gain: 0.4, pan: 0.3 },
    {
      kind: 'bass',
      wave: 'saw',
      filter: { type: 'lowpass', cutoff: 300, cutoffEnd: 1200 },
      notes: [
        { at: 0, dur: 1, pitch: 'C2' },
        { at: 4, dur: 2, pitch: 36 },
      ],
    },
    { kind: 'lead', wave: 'square', notes: [{ at: 8, dur: 1, pitch: 'Bb4' }] },
    { kind: 'pad', voices: 3, notes: [{ at: 0, dur: 8, pitch: 'A3' }] },
    { kind: 'riser', hits: [{ at: 12, beats: 4 }] },
  ],
}
