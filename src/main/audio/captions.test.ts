import { describe, expect, it } from 'vitest'
import type { Word } from '@shared/audio'
import { Cue } from '@shared/audio'
import { alignScript, wordsFromSentences } from './align'
import { buildCues, captionFiles } from './captions'

/** Words spaced `step` seconds apart, each `len` long. */
const words = (text: string, step = 0.4, len = 0.3, from = 0): Word[] =>
  text.split(' ').map((t, i) => ({ text: t, start: from + i * step, end: from + i * step + len }))

describe('buildCues', () => {
  it('makes cues of at most two lines of 32 characters', () => {
    const cues = buildCues(
      words('The quick brown fox jumps over the lazy dog while the band plays on and on forever'),
      { portrait: false },
    )
    expect(cues.length).toBeGreaterThan(1)
    for (const c of cues) {
      expect(c.lines.length).toBeLessThanOrEqual(2)
      for (const l of c.lines) expect(l.length).toBeLessThanOrEqual(32)
      expect(Cue.safeParse(c).success).toBe(true)
    }
  })

  it('uses 24 characters per line for portrait canvases', () => {
    const text = 'Captions on a tall canvas need shorter lines so they fit nicely on the screen'
    for (const c of buildCues(words(text), { portrait: true }))
      for (const l of c.lines) expect(l.length).toBeLessThanOrEqual(24)
  })

  it('keeps every cue at most 3.5 seconds', () => {
    const slow = words('one two three four five six seven eight nine ten', 1, 0.9)
    for (const c of buildCues(slow, { portrait: false }))
      expect(c.end - c.start).toBeLessThanOrEqual(3.5 + 1e-9)
  })

  it('keeps every cue at least 0.8 seconds, without overlapping the next', () => {
    const cues = buildCues(words('Hi there. Yes. Go now. Okay then. Fine.', 0.5, 0.2), {
      portrait: false,
    })
    cues.forEach((c, i) => {
      expect(c.end - c.start).toBeGreaterThanOrEqual(0.8 - 1e-9)
      const next = cues[i + 1]
      if (next) expect(c.end).toBeLessThanOrEqual(next.start + 1e-9)
    })
  })

  it('splits at sentence punctuation first', () => {
    const cues = buildCues(words('Welcome to the show. Today we talk about captions.', 0.5, 0.4), {
      portrait: false,
    })
    expect(cues[0]?.lines.join(' ')).toBe('Welcome to the show.')
    expect(cues[1]?.lines.join(' ')).toBe('Today we talk about captions.')
  })

  it('starts each cue at its first word and ends at its last word (timing comes from audio)', () => {
    const w = words('Alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu', 0.5, 0.4)
    const cues = buildCues(w, { portrait: false })
    expect(cues[0]?.start).toBe(0)
    expect(cues.at(-1)?.end).toBeCloseTo(w.at(-1)?.end ?? 0, 6)
  })

  it('returns nothing for no words', () => {
    expect(buildCues([], { portrait: false })).toEqual([])
  })
})

describe('alignScript', () => {
  const heard = words('welcome to motionwright')
  it('uses the script spelling when the word counts match', () => {
    const out = alignScript(heard, 'Welcome to Motionwright!')
    expect(out.map((w) => w.text)).toEqual(['Welcome', 'to', 'Motionwright!'])
  })
  it('keeps the transcript words when the counts differ', () => {
    const three = words('welcome to motionwright')
    expect(alignScript(three, 'Welcome to Motion wright').map((w) => w.text)).toEqual([
      'welcome',
      'to',
      'motionwright',
    ])
  })
  it('keeps the original times', () => {
    const three = words('welcome to motionwright')
    expect(alignScript(three, 'Welcome to Motionwright').map((w) => w.start)).toEqual(
      three.map((w) => w.start),
    )
  })
})

describe('captionFiles', () => {
  it('writes json and a script that sets window.CAPTIONS', () => {
    const cues = buildCues(words('Hello there friend.'), { portrait: false })
    const files = captionFiles(cues)
    expect(JSON.parse(files.json)).toEqual(cues)
    expect(files.js.startsWith('window.CAPTIONS = ')).toBe(true)
    expect(files.js.trim().endsWith(';')).toBe(true)
  })
})

describe('wordsFromSentences', () => {
  it('shares each sentence time evenly between its words', () => {
    const out = wordsFromSentences([
      { text: 'One two.', start: 0, end: 1 },
      { text: 'Three.', start: 1.5, end: 2 },
    ])
    expect(out).toEqual([
      { text: 'One', start: 0, end: 0.5 },
      { text: 'two.', start: 0.5, end: 1 },
      { text: 'Three.', start: 1.5, end: 2 },
    ])
  })
})
