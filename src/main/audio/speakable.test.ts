import { describe, expect, it } from 'vitest'
import { speakableText } from './speakable'

describe('speakableText', () => {
  it('uses contractions like a person talking', () => {
    expect(speakableText('It is simple and it does not need setup. We are ready.')).toBe(
      "It's simple and it doesn't need setup. We're ready.",
    )
    expect(speakableText('You cannot miss it and you will love it.')).toBe(
      "You can't miss it and you'll love it.",
    )
    expect(speakableText('We will not wait.')).toBe("We won't wait.")
  })

  it('leaves a sentence-final "is" alone', () => {
    expect(speakableText('That is what it is.')).toBe("That's what it is.")
  })

  it('spells symbols and drops markup', () => {
    expect(speakableText('**Save 20%** & relax; e.g. today')).toBe(
      'Save 20 percent and relax, for example today',
    )
    expect(speakableText('One thing - the end')).toBe('One thing, the end')
    expect(speakableText('A pause — then more')).toBe('A pause, then more')
  })

  it('removes emoji and extra spaces', () => {
    expect(speakableText('Go  now 🚀  please')).toBe('Go now please')
  })
})
