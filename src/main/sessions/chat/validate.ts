import type { ChatBlock, UserMessage } from '@shared/chat-blocks'
import { notImplemented } from '../../harness/not-implemented'
import type { ImageCheck, MentionCheck } from '../types'

type Of<T extends ChatBlock['type']> = Extract<ChatBlock, { type: T }>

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
  return notImplemented(`checkText(${sessionId}, ${message.text.length}, ${typeof checks})`)
}

/**
 * Answers (AC-25): the questions block exists, has no answers and is not superseded
 * (SessionErrors.questionsGone); every answer names one of its questions (SessionErrors.unknownQuestion).
 */
export function findQuestions(
  blocks: ChatBlock[],
  message: Extract<UserMessage, { kind: 'questions' }>,
): Of<'questions'> {
  return notImplemented(`findQuestions(${blocks.length}, ${message.questionsId})`)
}

/** Plan decision (AC-26): the plan exists and has no decision yet (SessionErrors.planGone). */
export function findPlan(
  blocks: ChatBlock[],
  message: Extract<UserMessage, { kind: 'plan-decision' }>,
): Of<'plan'> {
  return notImplemented(`findPlan(${blocks.length}, ${message.planId})`)
}

/** Output decision (AC-27): the output block exists, is undecided and not removed (SessionErrors.outputGone). */
export function findOutput(
  blocks: ChatBlock[],
  message: Extract<UserMessage, { kind: 'output-decision' }>,
): Of<'output'> {
  return notImplemented(`findOutput(${blocks.length}, ${message.outputBlockId})`)
}

/** Retry (AC-28) is allowed only when the last block is an error with `canRetry`. */
export function canRetry(blocks: ChatBlock[]): boolean {
  return notImplemented(`canRetry(${blocks.length})`)
}
