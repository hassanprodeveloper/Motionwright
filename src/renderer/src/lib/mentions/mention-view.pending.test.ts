import { describe, expect, it } from 'vitest'
import { MAX_MENTIONS_PER_MESSAGE } from '@shared/elements'
import type { Mention } from '@shared/elements'
import { addMention, applyMention, findMentionTrigger, keepMentionsInText } from './mention-view'

const at = (text: string) => findMentionTrigger(text, text.length)

describe('AC-39 typing @ opens the picker with the text after it as query', () => {
  it('opens at the start and after a space', () => {
    expect(at('@')).toEqual({ start: 0, query: '' })
    expect(at('use @lo')).toEqual({ start: 4, query: 'lo' })
    expect(at('use\n@Brand lo')).toEqual({ start: 4, query: 'Brand lo' })
  })

  it('does not open inside a word, after a line break in the query or two spaces', () => {
    expect(at('me@mail')).toBeUndefined()
    expect(at('@logo\nnext')).toBeUndefined()
    expect(at('@logo  x')).toBeUndefined()
    expect(at('no mention')).toBeUndefined()
  })

  it('uses the caret, not the end of the text', () => {
    expect(findMentionTrigger('@lo and more', 3)).toEqual({ start: 0, query: 'lo' })
  })
})

describe('AC-41 picking replaces the query and records the mention', () => {
  it('writes "@Name " and puts the caret after the space, keeping the rest', () => {
    const text = 'put @lo here'
    expect(applyMention(text, 7, { start: 4, query: 'lo' }, { name: 'Logo dark' })).toEqual({
      text: 'put @Logo dark  here',
      caret: 15,
    })
  })

  it('the same element once, at most 10 per message', () => {
    const m = (i: number): Mention => ({ id: `e${String(i)}`, kind: 'image', name: `E${String(i)}` })
    expect(addMention([m(1)], m(1))).toEqual([m(1)])
    let list: Mention[] = []
    for (let i = 0; i < 12; i++) list = addMention(list, m(i))
    expect(list).toHaveLength(MAX_MENTIONS_PER_MESSAGE)
  })

  it('drops mentions whose @Name was deleted from the text', () => {
    const logo: Mention = { id: 'a', kind: 'logo', name: 'Logo' }
    const font: Mention = { id: 'b', kind: 'font', name: 'Inter' }
    expect(keepMentionsInText([logo, font], 'use @Logo please')).toEqual([logo])
  })
})
