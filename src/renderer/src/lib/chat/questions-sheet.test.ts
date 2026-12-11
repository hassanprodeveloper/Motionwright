import { describe, expect, it } from 'vitest'
import type { ChatBlock } from '@shared/chat-blocks'
import type { Question } from '@shared/questions'
import {
  advance,
  buildAnswers,
  choose,
  emptySheet,
  goTo,
  isComplete,
  openQuestions,
  skip,
  type,
} from './questions-sheet'

const q = (id: string, multiSelect = false): Question => ({
  id,
  header: id,
  question: `${id}?`,
  multiSelect,
  allowOther: true,
  options: [
    { id: 'a', label: 'A' },
    { id: 'b', label: 'B' },
  ],
})
const qs = [q('one'), q('two', true), q('three')]
const block = (id: string, extra: object = {}): ChatBlock =>
  ({ type: 'questions', at: 0, id, questions: qs, ...extra }) as ChatBlock

describe('questions sheet', () => {
  it('finds the newest questions block only while it is open', () => {
    expect(openQuestions([block('x')])?.id).toBe('x')
    expect(openQuestions([block('x'), block('y', { superseded: true })])).toBeUndefined()
    expect(openQuestions([block('x', { answers: [] })])).toBeUndefined()
    expect(openQuestions([])).toBeUndefined()
  })
  it('a single-select pick moves to the next question; multi-select toggles and stays', () => {
    let s = choose(qs, emptySheet(), 'b')
    expect(s.picked.one).toEqual(['b'])
    expect(s.index).toBe(1)
    s = choose(qs, s, 'a')
    s = choose(qs, s, 'b')
    s = choose(qs, s, 'a')
    expect(s.picked.two).toEqual(['b'])
    expect(s.index).toBe(1)
  })
  it('skip moves on and wraps back to the first unanswered question', () => {
    let s = goTo(qs, emptySheet(), 2)
    s = skip(qs, s)
    expect(s.index).toBe(0)
    expect(isComplete(qs, s)).toBe(false)
    s = skip(qs, skip(qs, s))
    expect(isComplete(qs, s)).toBe(true)
  })
  it('builds one answer per question, typed text kept and blanks sent as Skipped', () => {
    let s = choose(qs, emptySheet(), 'a')
    s = type(qs, s, '  my own  ')
    s = advance(qs, s)
    expect(buildAnswers(qs, s)).toEqual([
      { questionId: 'one', optionIds: ['a'] },
      { questionId: 'two', optionIds: [], other: 'my own' },
      { questionId: 'three', optionIds: [], other: 'Skipped' },
    ])
  })
  it('goTo clamps to the list', () => {
    expect(goTo(qs, emptySheet(), 9).index).toBe(2)
    expect(goTo(qs, emptySheet(), -1).index).toBe(0)
  })
})
