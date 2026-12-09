import { describe, expect, it } from 'vitest'
import { anchorToSentences } from './align'

const sentences = [
  { text: 'Hello there.', start: 0, end: 1 },
  { text: 'Nice to meet you.', start: 1.4, end: 3 },
]

describe('anchorToSentences', () => {
  it('moves the first and last word of each sentence to the sentence edges', () => {
    const heard = [
      { text: 'Hello', start: 0.1, end: 0.5 },
      { text: 'there.', start: 0.5, end: 0.9 },
      { text: 'Nice', start: 1.8, end: 2 },
      { text: 'to', start: 2, end: 2.2 },
      { text: 'meet', start: 2.2, end: 2.5 },
      { text: 'you.', start: 2.5, end: 2.8 },
    ]
    const out = anchorToSentences(heard, sentences)
    expect(out.map((w) => [w.start, w.end])).toEqual([
      [0, 0.5],
      [0.5, 1],
      [1.4, 2],
      [2, 2.2],
      [2.2, 2.5],
      [2.5, 3],
    ])
  })

  it('leaves the words alone when the counts do not match', () => {
    const heard = [{ text: 'Hello', start: 0.1, end: 0.5 }]
    expect(anchorToSentences(heard, sentences)).toEqual(heard)
  })

  it('never makes a word end before it starts', () => {
    const heard = [
      { text: 'Hello', start: 0.1, end: 0.3 },
      { text: 'there.', start: 0.3, end: 0.4 },
      { text: 'Nice', start: 1.4, end: 1.5 },
      { text: 'to', start: 1.5, end: 1.6 },
      { text: 'meet', start: 1.6, end: 1.7 },
      { text: 'you.', start: 1.7, end: 1.75 },
    ]
    for (const w of anchorToSentences(heard, sentences))
      expect(w.end).toBeGreaterThanOrEqual(w.start)
  })
})
