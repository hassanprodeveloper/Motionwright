import type { ChatBlock } from '@shared/chat-blocks'
import type { Answer, Question } from '@shared/questions'

export type QuestionsBlock = Extract<ChatBlock, { type: 'questions' }>

/** Where the user is in the sheet: the shown question and what was picked, typed or skipped. */
export type SheetState = {
  index: number
  picked: Record<string, string[]>
  typed: Record<string, string>
  skipped: Record<string, boolean>
}

export const SKIPPED = 'Skipped'

export const emptySheet = (): SheetState => ({ index: 0, picked: {}, typed: {}, skipped: {} })

/** The newest questions block still waiting for answers, if any. */
export function openQuestions(blocks: readonly ChatBlock[]): QuestionsBlock | undefined {
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    if (b?.type === 'questions') return !b.answers && !b.superseded ? b : undefined
  }
  return undefined
}

const isAnswered = (s: SheetState, q: Question): boolean =>
  (s.picked[q.id]?.length ?? 0) > 0 || !!s.typed[q.id]?.trim() || !!s.skipped[q.id]

/** True once every question has a pick, typed text or a skip. */
export const isComplete = (qs: readonly Question[], s: SheetState): boolean =>
  qs.every((q) => isAnswered(s, q))

/** Moves to the next question without an answer (after the current one first), or stays when all are done. */
export function advance(qs: readonly Question[], s: SheetState): SheetState {
  const order = [...qs.keys()].map((k) => (s.index + 1 + k) % qs.length)
  const next = order.find((i) => {
    const q = qs[i]
    return q !== undefined && !isAnswered(s, q)
  })
  return next === undefined ? s : { ...s, index: next }
}

/** Picks an option: single-select replaces and moves on; multi-select toggles and stays. */
export function choose(qs: readonly Question[], s: SheetState, optionId: string): SheetState {
  const q = qs[s.index]
  if (!q) return s
  const ids = s.picked[q.id] ?? []
  if (q.multiSelect) {
    const next = ids.includes(optionId) ? ids.filter((x) => x !== optionId) : [...ids, optionId]
    return { ...s, picked: { ...s.picked, [q.id]: next } }
  }
  const skipped = { ...s.skipped, [q.id]: false }
  return advance(qs, { ...s, picked: { ...s.picked, [q.id]: [optionId] }, skipped })
}

/** Sets the typed answer of the shown question. */
export function type(qs: readonly Question[], s: SheetState, text: string): SheetState {
  const q = qs[s.index]
  return q ? { ...s, typed: { ...s.typed, [q.id]: text } } : s
}

/** Marks the shown question skipped and moves on. */
export function skip(qs: readonly Question[], s: SheetState): SheetState {
  const q = qs[s.index]
  return q ? advance(qs, { ...s, skipped: { ...s.skipped, [q.id]: true } }) : s
}

/** Goes to a question by index, clamped to the list. */
export const goTo = (qs: readonly Question[], s: SheetState, index: number): SheetState => ({
  ...s,
  index: Math.max(0, Math.min(qs.length - 1, index)),
})

/** One answer per question; a question with nothing picked or typed is sent as "Skipped". */
export function buildAnswers(qs: readonly Question[], s: SheetState): Answer[] {
  return qs.map((q) => {
    const optionIds = s.picked[q.id] ?? []
    const own = s.typed[q.id]?.trim()
    if (own) return { questionId: q.id, optionIds, other: own }
    return optionIds.length > 0
      ? { questionId: q.id, optionIds }
      : { questionId: q.id, optionIds, other: SKIPPED }
  })
}
