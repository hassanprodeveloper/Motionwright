import { describe, expect, it } from 'vitest'
import type { MessageBlock } from '@shared/blocks'
import { AskQuestionsInput } from '@shared/questions'
import {
  advance,
  answersOf,
  back,
  initialState,
  keyAction,
  pendingQuestions,
  pickOption,
  questionsStatus,
  setOther,
  skip,
  stepLabel,
  summaryRows,
  toggleOption,
} from './questions-view'

const opts = (rec = true) => [
  { id: 'a', label: 'A', ...(rec ? { recommended: true, reason: 'because' } : {}) },
  { id: 'b', label: 'B' },
  { id: 'c', label: 'C' },
]
const qs = AskQuestionsInput.parse({
  questions: [
    { id: 'q1', header: 'One', question: 'First?', options: opts() },
    { id: 'q2', header: 'Two', question: 'Second?', multiSelect: true, options: opts() },
    { id: 'q3', header: 'Three', question: 'Third?', options: opts() },
  ],
}).questions

describe('stepper', () => {
  it('starts at the first question, nothing answered', () => {
    expect(initialState()).toMatchObject({ step: 0 })
    expect(stepLabel(initialState(), qs.length)).toBe('Question 1 of 3')
  })

  it('a single-select pick answers and moves on', () => {
    const r = pickOption(qs, initialState(), 0, 'b')
    expect(r.state.step).toBe(1)
    expect(r.submit).toBeUndefined()
    expect(answersOf(qs, r.state)[0]).toEqual({ questionId: 'q1', optionIds: ['b'] })
  })

  it('a multi-select toggles and waits for an explicit advance', () => {
    let s = pickOption(qs, initialState(), 0, 'a').state
    s = toggleOption(qs, s, 1, 'a')
    s = toggleOption(qs, s, 1, 'c')
    expect(s.step).toBe(1)
    expect(answersOf(qs, s)[1]?.optionIds).toEqual(['a', 'c'])
    expect(advance(qs, s).state.step).toBe(2)
    s = toggleOption(qs, s, 1, 'a')
    expect(answersOf(qs, s)[1]?.optionIds).toEqual(['c'])
  })

  it('does not advance an unanswered step', () => {
    const r = advance(qs, initialState())
    expect(r.state.step).toBe(0)
  })

  it('submits when the last question is answered, with every answer', () => {
    let s = pickOption(qs, initialState(), 0, 'a').state
    s = toggleOption(qs, s, 1, 'b')
    s = advance(qs, s).state
    const r = pickOption(qs, s, 2, 'c')
    expect(r.submit).toEqual([
      { questionId: 'q1', optionIds: ['a'] },
      { questionId: 'q2', optionIds: ['b'] },
      { questionId: 'q3', optionIds: ['c'] },
    ])
  })

  it('a single question submits on the first pick', () => {
    const one = qs.slice(0, 1)
    expect(pickOption(one, initialState(), 0, 'a').submit).toHaveLength(1)
  })

  it('free text answers a single-select and replaces a pick', () => {
    let s = pickOption(qs, initialState(), 0, 'a').state
    s = back(s)
    s = setOther(qs, s, 0, 'my own')
    expect(answersOf(qs, s)[0]).toEqual({ questionId: 'q1', optionIds: [], other: 'my own' })
    expect(advance(qs, s).state.step).toBe(1)
  })

  it('picking an option clears free text on a single-select', () => {
    let s = setOther(qs, initialState(), 0, 'mine')
    s = pickOption(qs, s, 0, 'b').state
    expect(answersOf(qs, s)[0]).toEqual({ questionId: 'q1', optionIds: ['b'] })
  })

  it('editing an earlier answer keeps the later ones and moves on', () => {
    let s = pickOption(qs, initialState(), 0, 'a').state
    s = back(pickOption(qs, advance(qs, toggleOption(qs, s, 1, 'a')).state, 2, 'a').state)
    expect(s.step).toBe(1)
    const edited = pickOption(qs, { ...s, step: 0 }, 0, 'c')
    expect(edited.state.step).toBe(1)
    expect(edited.submit).toBeUndefined()
  })

  it('back never goes below the first step', () => {
    expect(back(initialState()).step).toBe(0)
  })

  it('jumping to the last answered question and advancing submits when all are answered', () => {
    let s = pickOption(qs, initialState(), 0, 'a').state
    s = advance(qs, toggleOption(qs, s, 1, 'a')).state
    const done = pickOption(qs, s, 2, 'a')
    expect(done.submit).toBeDefined()
  })
})

describe('keyAction', () => {
  it('maps digits to options, the next digit to Something else', () => {
    const q = qs[0]
    if (!q) throw new Error('none')
    expect(keyAction(q, '1')).toEqual({ type: 'pick', optionId: 'a' })
    expect(keyAction(q, '3')).toEqual({ type: 'pick', optionId: 'c' })
    expect(keyAction(q, '4')).toEqual({ type: 'other' })
    expect(keyAction(q, '5')).toBeUndefined()
    expect(keyAction(q, 'x')).toBeUndefined()
  })
})

describe('summary and status', () => {
  const card = (over: Partial<Extract<MessageBlock, { type: 'questions' }>> = {}) =>
    ({ type: 'questions', id: 'x', at: '', questions: qs, ...over }) as Extract<
      MessageBlock,
      { type: 'questions' }
    >
  it('maps block state to a status', () => {
    expect(questionsStatus(card())).toBe('pending')
    expect(questionsStatus(card({ superseded: true }))).toBe('answered-in-chat')
    expect(questionsStatus(card({ answers: [] }))).toBe('answered')
  })
  it('lists header and answer per question', () => {
    const rows = summaryRows(
      card({
        answers: [
          { questionId: 'q1', optionIds: ['a'] },
          { questionId: 'q2', optionIds: ['a', 'b'], other: 'more' },
          { questionId: 'q3', optionIds: [], other: 'own' },
        ],
      }),
    )
    expect(rows).toEqual([
      { label: 'One', value: 'A' },
      { label: 'Two', value: 'A; B; more' },
      { label: 'Three', value: 'own' },
    ])
  })
})

describe('skip', () => {
  it('moves on without an answer and sends the skip with the rest', () => {
    let r = skip(qs, initialState())
    expect(r.state.step).toBe(1)
    r = pickOption(qs, r.state, 1, 'a')
    r = advance(qs, r.state)
    r = skip(qs, r.state)
    expect(r.submit).toEqual([
      { questionId: 'q1', optionIds: [], skipped: true },
      { questionId: 'q2', optionIds: ['a'] },
      { questionId: 'q3', optionIds: [], skipped: true },
    ])
  })
  it('a later pick replaces a skip', () => {
    const skipped = skip(qs, initialState()).state
    const picked = pickOption(qs, { ...skipped, step: 0 }, 0, 'b').state
    expect(answersOf(qs, picked)[0]).toEqual({ questionId: 'q1', optionIds: ['b'] })
  })
})

describe('pendingQuestions', () => {
  const card = (extra: object): MessageBlock =>
    ({ type: 'questions', id: 'x', questions: qs, ...extra }) as MessageBlock
  it('finds the open card and ignores answered or superseded ones', () => {
    expect(pendingQuestions([card({ answers: [] })])).toBeUndefined()
    expect(pendingQuestions([card({ superseded: true })])).toBeUndefined()
    expect(pendingQuestions([card({})])?.id).toBe('x')
  })
})
