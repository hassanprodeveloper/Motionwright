import type { ChatBlock, UserMessage } from '@shared/chat-blocks'
import { SessionErrors, type ImageCheck, type MentionCheck } from '../types'

type Of<T extends ChatBlock['type']> = Extract<ChatBlock, { type: T }>

const find = <T extends ChatBlock['type']>(blocks: ChatBlock[], type: T, id: string) =>
  blocks.find((b): b is Of<T> => b.type === type && b.id === id)

/**
 * Text messages (AC-24): no duplicate mention ids (SessionErrors.duplicateMention), every mention
 * found by `elements.get` (SessionErrors.badMention), attachments passed to `images` (which throws
 * when one is gone). Schema rules are already applied by Zod.
 */
export async function checkText(
  sessionId: string,
  message: Extract<UserMessage, { kind: 'text' }>,
  checks: { elements: MentionCheck; images: ImageCheck },
): Promise<void> {
  const mentions = message.mentions ?? []
  if (new Set(mentions.map((m) => m.id)).size !== mentions.length) {
    throw new Error(SessionErrors.duplicateMention)
  }
  for (const m of mentions) {
    if (!(await checks.elements.get({ id: m.id, kind: m.kind })))
      throw new Error(SessionErrors.badMention)
  }
  const images = message.attachments ?? []
  if (images.length > 0) await checks.images(sessionId, images)
}

/**
 * Answers (AC-25): the questions block exists, has no answers and is not superseded
 * (SessionErrors.questionsGone); every answer names one of its questions (SessionErrors.unknownQuestion).
 */
export function findQuestions(
  blocks: ChatBlock[],
  message: Extract<UserMessage, { kind: 'questions' }>,
): Of<'questions'> {
  const block = find(blocks, 'questions', message.questionsId)
  if (!block || block.answers || block.superseded) throw new Error(SessionErrors.questionsGone)
  const ids = new Set(block.questions.map((q) => q.id))
  if (message.answers.some((a) => !ids.has(a.questionId))) {
    throw new Error(SessionErrors.unknownQuestion)
  }
  return block
}

/** Plan decision (AC-26): the plan exists and has no decision yet (SessionErrors.planGone). */
export function findPlan(
  blocks: ChatBlock[],
  message: Extract<UserMessage, { kind: 'plan-decision' }>,
): Of<'plan'> {
  const block = find(blocks, 'plan', message.planId)
  if (!block || block.decision) throw new Error(SessionErrors.planGone)
  return block
}

/** Output decision (AC-27): the output block exists, is undecided and not removed (SessionErrors.outputGone). */
export function findOutput(
  blocks: ChatBlock[],
  message: Extract<UserMessage, { kind: 'output-decision' }>,
): Of<'output'> {
  const block = find(blocks, 'output', message.outputBlockId)
  if (!block || block.decision || block.removed) throw new Error(SessionErrors.outputGone)
  return block
}

/** Retry (AC-28) is allowed only when the last block is an error with `canRetry`. */
export function canRetry(blocks: ChatBlock[]): boolean {
  const last = blocks.at(-1)
  return last?.type === 'error' && last.canRetry
}
