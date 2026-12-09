import { describe, expect, it } from 'vitest'
import { AskQuestionsInput, answerText, answersText, validateAnswers } from './questions'

const q = (over: Record<string, unknown> = {}) => ({
  id: 'hook',
  header: 'Hook',
  question: 'Which hook?',
  options: [
    { id: 'a', label: 'Bold claim', recommended: true, reason: 'Fits short videos' },
    { id: 'b', label: 'Question' },
  ],
  ...over,
})
const plain = [
  { id: 'a', label: 'A' },
  { id: 'b', label: 'B' },
]

describe('AskQuestionsInput', () => {
  it('accepts 1-4 questions and defaults allowOther to true', () => {
    const r = AskQuestionsInput.parse({ questions: [q()] })
    expect(r.questions[0]?.allowOther).toBe(true)
  })
  it('rejects 0 or 5 questions, 1 option, 5 options, long header', () => {
    expect(AskQuestionsInput.safeParse({ questions: [] }).success).toBe(false)
    const five = Array.from({ length: 5 }, (_, i) => q({ id: `q${i}` }))
    expect(AskQuestionsInput.safeParse({ questions: five }).success).toBe(false)
    const one = [{ id: 'a', label: 'A', recommended: true, reason: 'r' }]
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: one })] }).success).toBe(false)
    const many = ['a', 'b', 'c', 'd', 'e'].map((id, i) => ({
      id,
      label: id,
      ...(i === 0 ? { recommended: true, reason: 'r' } : {}),
    }))
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: many })] }).success).toBe(false)
    expect(
      AskQuestionsInput.safeParse({ questions: [q({ header: 'x'.repeat(13) })] }).success,
    ).toBe(false)
  })
  it('rejects duplicate question or option ids', () => {
    expect(AskQuestionsInput.safeParse({ questions: [q(), q()] }).success).toBe(false)
    const dup = [
      { id: 'a', label: 'A', recommended: true, reason: 'r' },
      { id: 'a', label: 'B' },
    ]
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: dup })] }).success).toBe(false)
  })
  it('allows one recommended option, first, with a reason', () => {
    const two = [
      { id: 'a', label: 'A', recommended: true, reason: 'r' },
      { id: 'b', label: 'B', recommended: true, reason: 'r' },
    ]
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: two })] }).success).toBe(false)
    const second = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B', recommended: true, reason: 'r' },
    ]
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: second })] }).success).toBe(false)
    const noReason = [
      { id: 'a', label: 'A', recommended: true },
      { id: 'b', label: 'B' },
    ]
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: noReason })] }).success).toBe(
      false,
    )
  })
  it('requires a recommended option on every question', () => {
    expect(AskQuestionsInput.safeParse({ questions: [q({ options: plain })] }).success).toBe(false)
  })
})

describe('validateAnswers', () => {
  const qs = AskQuestionsInput.parse({
    questions: [q(), q({ id: 'tags', multiSelect: true })],
  }).questions
  const ok = { questionId: 'tags', optionIds: ['a'] }
  it('accepts a complete answer set', () => {
    expect(
      validateAnswers(qs, [
        { questionId: 'hook', optionIds: ['a'] },
        { questionId: 'tags', optionIds: ['a', 'b'] },
      ]),
    ).toBeUndefined()
  })
  it('accepts free text instead of an option', () => {
    expect(
      validateAnswers(qs, [
        { questionId: 'hook', optionIds: [], other: 'My own' },
        { questionId: 'tags', optionIds: [], other: 'x' },
      ]),
    ).toBeUndefined()
  })
  it('refuses missing, unknown, empty and multiple picks on single-select', () => {
    expect(validateAnswers(qs, [{ questionId: 'hook', optionIds: ['a'] }])).toMatch(/answer/i)
    expect(validateAnswers(qs, [{ questionId: 'hook', optionIds: ['zz'] }, ok])).toMatch(/unknown/i)
    expect(validateAnswers(qs, [{ questionId: 'hook', optionIds: [], other: '  ' }, ok])).toMatch(
      /answer/i,
    )
    expect(validateAnswers(qs, [{ questionId: 'hook', optionIds: ['a', 'b'] }, ok])).toMatch(/one/i)
  })
})

describe('skipped answers', () => {
  const qs = AskQuestionsInput.parse({ questions: [q(), q({ id: 'tags' })] }).questions
  const skip = { questionId: 'tags', optionIds: [], skipped: true }
  it('accepts a skipped question and says so in the text sent to the agent', () => {
    const answers = [{ questionId: 'hook', optionIds: ['a'] }, skip]
    expect(validateAnswers(qs, answers)).toBeUndefined()
    expect(answersText(qs, answers)).toContain('- Which hook?: skipped')
  })
  it('still refuses a question with no answer and no skip', () => {
    expect(validateAnswers(qs, [{ questionId: 'hook', optionIds: ['a'] }])).toMatch(/answer/i)
  })
})

describe('answer text', () => {
  const qs = AskQuestionsInput.parse({ questions: [q()] }).questions
  it('names labels and free text', () => {
    const first = qs[0]
    if (!first) throw new Error('no question')
    expect(answerText(first, { questionId: 'hook', optionIds: ['b'] })).toBe('Question')
    expect(answerText(first, { questionId: 'hook', optionIds: ['a'], other: ' extra ' })).toBe(
      'Bold claim; extra',
    )
    expect(answersText(qs, [{ questionId: 'hook', optionIds: [], other: 'mine' }])).toBe(
      '- Which hook?: mine',
    )
  })
})
