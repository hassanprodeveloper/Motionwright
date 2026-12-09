import { describe, expect, it } from 'vitest'
import { analyseTakes, chooseTake } from './takes'
import { speechSeconds, synthSpeech } from './synthetic-speech'
import type { Synth } from './synthetic-speech'

const TEXT = 'Welcome back, today we look at three simple ideas.' // 9 words
const RATE = 8000
const good = (o: Partial<Synth> = {}) => ({
  samples: synthSpeech({ seconds: speechSeconds(TEXT) + 0.35, ...o }),
  rate: RATE,
})
const codes = (t: { failures: string[] }) => t.failures

describe('analyseTakes', () => {
  it('passes a plausible take', () => {
    expect(codes(analyseTakes(TEXT, [good(), good()])[0]!)).toEqual([])
  })

  it('rejects an empty or silent take', () => {
    const silent = { samples: new Float32Array(RATE * 2), rate: RATE }
    expect(codes(analyseTakes(TEXT, [silent, good()])[0]!)).toContain('empty')
    expect(codes(analyseTakes(TEXT, [{ samples: new Float32Array(0), rate: RATE }])[0]!)).toContain(
      'empty',
    )
  })

  it('rejects clipping', () => {
    expect(codes(analyseTakes(TEXT, [good({ level: 1.5 }), good()])[0]!)).toContain('clipped')
  })

  it('rejects a take far too short or too long for the text', () => {
    expect(codes(analyseTakes(TEXT, [good({ seconds: 0.9, tail: 0.3 })])[0]!)).toContain(
      'too-short',
    )
    expect(codes(analyseTakes(TEXT, [good({ seconds: 12 })])[0]!)).toContain('too-long')
  })

  it('rejects a long silence inside the take', () => {
    expect(codes(analyseTakes(TEXT, [good({ gap: 1.4, seconds: 5 })])[0]!)).toContain(
      'long-silence',
    )
  })

  it('rejects a cut-off ending', () => {
    expect(codes(analyseTakes(TEXT, [good({ abrupt: true, tail: 0 }), good()])[0]!)).toContain(
      'cut-off',
    )
  })

  it('rejects a drone with no variation', () => {
    expect(codes(analyseTakes(TEXT, [good({ flat: true }), good()])[0]!)).toContain('flat')
  })

  it('flags a take much longer than its siblings as a loop, and much shorter as cut off', () => {
    const verdicts = analyseTakes(TEXT, [good(), good(), good({ seconds: 5.2 })])
    expect(codes(verdicts[2]!)).toContain('loop')
    const short = analyseTakes(TEXT, [good(), good(), good({ seconds: 1.9 })])
    expect(codes(short[2]!)).toContain('cut-off')
  })
})

describe('chooseTake', () => {
  it('picks the clean take closest to the median length', () => {
    const takes = [good({ seconds: 3.2 }), good({ seconds: 3.6 }), good({ seconds: 3.9 })]
    const choice = chooseTake(TEXT, takes)
    expect(choice).toMatchObject({ index: 1, degraded: false, reasons: [] })
  })

  it('skips a failing take', () => {
    const choice = chooseTake(TEXT, [good({ level: 1.5 }), good()])
    expect(choice).toMatchObject({ index: 1, degraded: false })
  })

  it('takes the least bad and says why when every take fails', () => {
    const choice = chooseTake(TEXT, [
      good({ level: 1.5, flat: true }),
      good({ level: 1.5 }),
    ])
    expect(choice.index).toBe(1)
    expect(choice.degraded).toBe(true)
    expect(choice.reasons).toEqual(['clipped'])
  })

  it('works with a single take', () => {
    expect(chooseTake(TEXT, [good()])).toMatchObject({ index: 0, degraded: false })
  })
})
