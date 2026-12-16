import { z } from 'zod'
import { Stamp } from './stamp'
import { AttachmentRef, ATTACH_LIMITS } from './attachments'
import { ThinkingBlock, ToolCallBlock, TurnBlock } from './blocks-stream'
import { Answer, Question } from './questions'
import { ResearchBlock } from './research'
import { JobLane } from './jobs'
import { OutputKind, VersionId } from './outputs'
import { PaletteOption } from './brand-palette'
import { FontOption } from './fonts'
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
  z.object({
    type: z.literal('job'),
    at: Stamp,
    id,
    jobId: z.uuid(),
    lane: JobLane,
    label: z.string(),
  }),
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
  /** 1 to 3 checked palettes made by code (spec 057); the button sends the palette id, never a colour. */
  z.object({
    type: z.literal('palette-options'),
    at: Stamp,
    id,
    palettes: z.array(PaletteOption).min(1).max(6),
    /** The palette the user applied. */
    appliedId: z.string().optional(),
  }),
  /** Font candidates with Use buttons (spec 057); the button sends the candidate id. */
  z.object({
    type: z.literal('font-options'),
    at: Stamp,
    id,
    fonts: z.array(FontOption).min(1).max(8),
    /** Candidate ids already used, by role. */
    used: z
      .array(z.object({ id: z.string(), role: z.enum(['heading', 'body', 'both']) }))
      .optional(),
  }),
  /** A line from the harness, for example "Resumed: render finished". */
  z.object({ type: z.literal('note'), at: Stamp, id, text: z.string() }),
  /**
   * A harness line with an optional action (spec 054 waits and recovery, spec 055 memory). `action.token`
   * is single use; the main process resolves it.
   */
  z.object({
    type: z.literal('notice'),
    at: Stamp,
    id,
    topic: z.enum(['wait', 'recovery', 'pause', 'memory']),
    text: z.string(),
    action: z
      .object({
        label: z.string(),
        kind: z.enum(['cancel-wait', 'undo-memory']),
        token: z.string(),
      })
      .optional(),
    done: z.boolean().optional(),
  }),
  /** The agent asks before a sensitive app action (spec 056); runs only from the user's click. */
  z.object({
    type: z.literal('confirm'),
    at: Stamp,
    id,
    title: z.string(),
    description: z.string(),
    token: z.string(),
    state: z.enum(['pending', 'done', 'cancelled', 'expired', 'failed']),
    /** The turn had read web pages or files when it asked (spec 056 AC-13). */
    outsideContent: z.boolean().optional(),
    result: z.string().optional(),
  }),
  /** A strip of small frames or images the agent or a verify step shows while work runs (spec 062). */
  z.object({
    type: z.literal('frames'),
    at: Stamp,
    id,
    title: z.string(),
    /** One plain line of detail under the strip. */
    caption: z.string().optional(),
    jobId: z.uuid().optional(),
    items: z
      .array(z.object({ url: z.string().min(1), label: z.string().optional() }))
      .min(1)
      .max(60),
  }),
  /** A failed job or check, with its detail and what the user can do (spec 062). */
  z.object({
    type: z.literal('problem'),
    at: Stamp,
    id,
    title: z.string(),
    detail: z.string(),
    jobId: z.uuid().optional(),
    canRetry: z.boolean(),
  }),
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
    .refine(
      (m) => m.text.length > 0 || (m.attachments?.length ?? 0) > 0 || (m.mentions?.length ?? 0) > 0,
      {
        message: 'Write a message, attach an image or mention an element.',
      },
    ),
  z.object({ kind: z.literal('questions'), questionsId: id, answers: z.array(Answer).min(1) }),
  z.object({
    kind: z.literal('plan-decision'),
    planId: id,
    decision: Decision,
    note: z.string().optional(),
  }),
  z.object({
    kind: z.literal('output-decision'),
    outputBlockId: id,
    decision: Decision,
    note: z.string().optional(),
  }),
])
export type UserMessage = z.infer<typeof UserMessage>
