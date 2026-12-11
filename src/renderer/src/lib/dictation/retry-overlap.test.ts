import { describe, expect, it } from 'vitest'
import { trimLandedOverlap } from './retry-overlap'

describe('trimLandedOverlap', () => {
  it('keeps everything when nothing landed', () => {
    expect(trimLandedOverlap('', ' hello there ')).toEqual({ text: 'hello there', matched: true })
  })

  it('returns only what follows the landed words', () => {
    const landed = 'The quick brown fox jumps over'
    const retried = 'The quick brown fox jumps over the lazy dog.'
    expect(trimLandedOverlap(landed, retried)).toEqual({ text: 'the lazy dog.', matched: true })
  })

  it('ignores case and punctuation when matching', () => {
    const result = trimLandedOverlap('one two, three four five', 'One two three. Four five six')
    expect(result).toEqual({ text: 'six', matched: true })
  })

  it('inserts everything and says so when the landed words are not found', () => {
    expect(trimLandedOverlap('alpha beta gamma', 'completely different words')).toEqual({
      text: 'completely different words',
      matched: false,
    })
  })

  it('returns nothing when the retry adds no words', () => {
    expect(trimLandedOverlap('a b c d e', 'a b c d e')).toEqual({ text: '', matched: true })
  })
})
