import { describe, expect, it } from 'vitest'
import { checkBeatSync, beatGrid } from './soundtrack-beats'
import { demoScore } from './soundtrack-fixture'
import { Score, scoreSeconds } from './soundtrack-score'
import { stereoWav } from './soundtrack-wav'

describe('soundtrack score (spec 061 AC-8)', () => {
  it('accepts a full score with defaults filled in', () => {
    const s = Score.parse(demoScore)
    expect(s.beatsPerBar).toBe(4)
    expect(scoreSeconds(s)).toBe(8)
  })
  it('refuses pieces outside 5 to 180 s, bad patterns, bad notes and too many tracks', () => {
    expect(Score.safeParse({ ...demoScore, bars: 1 }).success).toBe(false)
    expect(Score.safeParse({ ...demoScore, bars: 400, bpm: 40 }).success).toBe(false)
    const track = (t: object) => ({ ...demoScore, tracks: [t] })
    expect(Score.safeParse(track({ kind: 'kick', pattern: '....' })).success).toBe(false)
    expect(Score.safeParse(track({ kind: 'kick', pattern: 'x-x' })).success).toBe(false)
    expect(
      Score.safeParse(track({ kind: 'bass', notes: [{ at: 0, dur: 1, pitch: 'H9' }] })).success,
    ).toBe(false)
    expect(Score.safeParse({ ...demoScore, tracks: [] }).success).toBe(false)
  })
})

describe('beat grid and checkBeatSync', () => {
  it('lists beats and downbeats at the tempo', () => {
    const g = beatGrid({ bpm: 120, beatsPerBar: 4, bars: 2 })
    expect(g.beats).toEqual([0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5])
    expect(g.downbeats).toEqual([0, 2])
    expect(g.seconds).toBe(4)
  })
  it('returns cuts further than the tolerance from every beat, with the beat to move to', () => {
    const beats = [0, 0.5, 1, 1.5]
    const r = checkBeatSync(beats, [0.02, 0.5, 0.8, 1.45], 0.06)
    expect(r.ok).toBe(false)
    expect(r.misaligned).toEqual([{ cut: 0.8, nearest: 1, offset: 0.2 }])
    expect(checkBeatSync(beats, [0.5, 1.03]).ok).toBe(true)
    expect(checkBeatSync([], [1]).misaligned).toHaveLength(1)
  })
})

describe('stereo WAV writer', () => {
  it('writes a 44.1 kHz 16-bit stereo header and clamps samples', () => {
    const wav = stereoWav(new Float32Array([0, 2, -2]), new Float32Array([0.5, 0, 0]), 44100)
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF')
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE')
    expect(wav.readUInt16LE(22)).toBe(2)
    expect(wav.readUInt32LE(24)).toBe(44100)
    expect(wav.readUInt32LE(28)).toBe(176400)
    expect(wav.readUInt16LE(34)).toBe(16)
    expect(wav.readUInt32LE(40)).toBe(12)
    expect(wav.length).toBe(56)
    expect(wav.readInt16LE(48)).toBe(32767)
    expect(wav.readInt16LE(52)).toBe(-32767)
    expect(wav.readInt16LE(46)).toBe(16384)
  })
})
