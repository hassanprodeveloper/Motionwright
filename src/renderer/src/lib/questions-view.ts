import type { MessageBlock } from '@shared/blocks'
import { answerText } from '@shared/questions'
import type { Answer, Question } from '@shared/questions'
import type { SummaryRow } from './chat-view'

type Card = Extract<MessageBlock, { type: 'questions' }>

export type Draft = { optionIds: string[]; other: string; skipped?: boolean }
/** Where the user is in the stepper and what they have answered so far. */
export type QState = { step: number; drafts: Record<string, Draft> }
export type Step = {
  state: QState
  /** Set when the last answer was given: the whole card is ready to send. */ submit?: Answer[]
}

export const draftOf = (s: QState, q: Question): Draft =>
  s.drafts[q.id] ?? { optionIds: [], other: '' }
const isAnswered = (d: Draft): boolean =>
  d.skipped === true || d.optionIds.length > 0 || d.other.trim().length > 0
const put = (s: QState, q: Question, d: Draft): QState => ({
  ...s,
  drafts: { ...s.drafts, [q.id]: d },
})

export const initialState = (): QState => ({ step: 0, drafts: {} })

export const stepLabel = (s: QState, count: number): string => `Question ${s.step + 1} of ${count}`

/** True when the question at `index` has an answer (an option or typed text). */
export const stepAnswered = (qs: readonly Question[], s: QState, index: number): boolean => {
  const q = qs[index]
  return q ? isAnswered(draftOf(s, q)) : false
}

/** The answers given so far, one per question that has one, in question order. */
export function answersOf(qs: readonly Question[], s: QState): Answer[] {
  return qs.flatMap((q): Answer[] => {
    const d = draftOf(s, q)
    if (!isAnswered(d)) return []
    if (d.skipped) return [{ questionId: q.id, optionIds: [], skipped: true }]
    const other = d.other.trim()
    return [{ questionId: q.id, optionIds: d.optionIds, ...(other ? { other } : {}) }]
  })
}

/** Moves to the next step; on the last step it submits when everything is answered, else goes to the first gap. */
export function advance(qs: readonly Question[], s: QState): Step {
  if (!stepAnswered(qs, s, s.step)) return { state: s }
  if (s.step < qs.length - 1) return { state: { ...s, step: s.step + 1 } }
  const gap = qs.findIndex((_, i) => !stepAnswered(qs, s, i))
  if (gap >= 0) return { state: { ...s, step: gap } }
  return { state: s, submit: answersOf(qs, s) }
}

/** Skips the question on this step and moves on; on the last step the card is sent. */
export function skip(qs: readonly Question[], s: QState): Step {
  const q = qs[s.step]
  if (!q) return { state: s }
  return advance(qs, put(s, q, { optionIds: [], other: '', skipped: true }))
}

export const back = (s: QState): QState => ({ ...s, step: Math.max(0, s.step - 1) })
export const goTo = (qs: readonly Question[], s: QState, step: number): QState => ({
  ...s,
  step: Math.min(Math.max(0, step), qs.length - 1),
})

/** Multi-select: toggles an option without moving on. */
export function toggleOption(
  qs: readonly Question[],
  s: QState,
  index: number,
  optionId: string,
): QState {
  const q = qs[index]
  if (!q) return s
  const d = draftOf(s, q)
  const optionIds = d.optionIds.includes(optionId)
    ? d.optionIds.filter((x) => x !== optionId)
    : [...d.optionIds, optionId]
  return put(s, q, { optionIds, other: d.other })
}

/** Single-select: picks an option (clearing typed text) and moves on; multi-select only toggles. */
export function pickOption(
  qs: readonly Question[],
  s: QState,
  index: number,
  optionId: string,
): Step {
  const q = qs[index]
  if (!q) return { state: s }
  if (q.multiSelect) return { state: toggleOption(qs, s, index, optionId) }
  return advance(qs, put({ ...s, step: index }, q, { optionIds: [optionId], other: '' }))
}

/** Types into "Something else"; on a single-select typing replaces the picked option. */
export function setOther(qs: readonly Question[], s: QState, index: number, text: string): QState {
  const q = qs[index]
  if (!q) return s
  const d = draftOf(s, q)
  const optionIds = !q.multiSelect && text.trim() ? [] : d.optionIds
  return put(s, q, { optionIds, other: text })
}

export type KeyAction = { type: 'pick'; optionId: string } | { type: 'other' }

/** 1-4 choose that option; the number after the last option focuses "Something else". */
export function keyAction(q: Question, key: string): KeyAction | undefined {
  if (!/^[1-9]$/.test(key)) return undefined
  const n = Number(key)
  const option = q.options[n - 1]
  if (option) return { type: 'pick', optionId: option.id }
  return n === q.options.length + 1 && q.allowOther ? { type: 'other' } : undefined
}

export type QuestionsStatus = 'pending' | 'answered' | 'answered-in-chat'
export const questionsStatus = (b: Card): QuestionsStatus =>
  b.superseded ? 'answered-in-chat' : b.answers ? 'answered' : 'pending'

/** The read-only rows an answered card collapses to: the question's chip label and the answer. */
export function summaryRows(b: Card): SummaryRow[] {
  return b.questions.flatMap((q): SummaryRow[] => {
    const a = b.answers?.find((x) => x.questionId === q.id)
    return a ? [{ label: q.header, value: answerText(q, a) }] : []
  })
}

/** The open questions card, if any: it is asked in the dock instead of the prompt box. */
export function pendingQuestions(blocks: readonly MessageBlock[]): Card | undefined {
  return blocks.findLast(
    (b): b is Card => b.type === 'questions' && questionsStatus(b) === 'pending',
  )
}
