import { z } from 'zod'
import { Stamp } from './stamp'
import { AttachmentRef, ATTACH_LIMITS } from './attachments'
import { ThinkingBlock, ToolCallBlock, TurnBlock } from './blocks-stream'
import { Answer, Question } from './questions'
import { ResearchBlock } from './research'
import { JobLane } from './jobs'
import { OutputKind, VersionId } from './outputs'
import { MAX_MENTIONS_PER_MESSAGE, Mention } from './elements'

const id = z.string().min(1)
const Decision = z.enum(['approved', 'changes-requested'])

/**
 * One typed element of a session's chat (ADR 0011, 0023). Replaces `blocks.ts` at cutover:
 * forms/choices/navigation are gone (ask_questions covers them); progress/result become job/output.
 */
export const ChatBlock = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('text'),
    at: Stamp,
    id,
    role: z.enum(['user', 'agent']),
    text: z.string(),
    attachments: z.array(AttachmentRef).optional(),
    mentions: z.array(Mention).max(MAX_MENTIONS_PER_MESSAGE).optional(),
    streaming: z.boolean().optional(),
    endedAt: Stamp,
  }),
  ThinkingBlock,
  ToolCallBlock,
  TurnBlock,
  z.object({
    type: z.literal('questions'),
    at: Stamp,
    id,
    title: z.string().optional(),
    questions: z.array(Question).min(1).max(4),
    answers: z.array(Answer).optional(),
    error: z.string().optional(),
    superseded: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('plan'),
    at: Stamp,
    id,
    title: z.string(),
    summary: z.string(),
    steps: z.array(z.object({ title: z.string(), detail: z.string().optional() })).min(1),
    decision: Decision.optional(),
  }),
  /** A queued or running job; the UI reads live state from `jobs:changed`. */
  z.object({ type: z.literal('job'), at: Stamp, id, jobId: z.uuid(), lane: JobLane, label: z.string() }),
  /** A version of an output the session made. */
  z.object({
    type: z.literal('output'),
    at: Stamp,
    id,
    outputId: z.uuid(),
    versionId: VersionId,
    kind: OutputKind,
    title: z.string(),
    decision: Decision.optional(),
    /** True when a rollback removed this version. */
    removed: z.boolean().optional(),
  }),
  ResearchBlock,
  /** A line from the harness, for example "Resumed: render finished". */
  z.object({ type: z.literal('note'), at: Stamp, id, text: z.string() }),
  z.object({ type: z.literal('error'), at: Stamp, id, message: z.string(), canRetry: z.boolean() }),
])
export type ChatBlock = z.infer<typeof ChatBlock>

/** What the user can send. */
export const UserMessage = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('text'),
      text: z.string().trim(),
      attachments: z.array(z.uuid()).max(ATTACH_LIMITS.maxCount).optional(),
      mentions: z.array(Mention).max(MAX_MENTIONS_PER_MESSAGE).optional(),
    })
    .refine((m) => m.text.length > 0 || (m.attachments?.length ?? 0) > 0 || (m.mentions?.length ?? 0) > 0, {
      message: 'Write a message, attach an image or mention an element.',
    }),
  z.object({ kind: z.literal('questions'), questionsId: id, answers: z.array(Answer).min(1) }),
  z.object({ kind: z.literal('plan-decision'), planId: id, decision: Decision, note: z.string().optional() }),
  z.object({ kind: z.literal('output-decision'), outputBlockId: id, decision: Decision, note: z.string().optional() }),
])
export type UserMessage = z.infer<typeof UserMessage>
