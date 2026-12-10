import { z } from 'zod'
import { Stamp } from './stamp'
import { Checks } from './checks'
import { RenderStage } from './render'
import { Media } from './still'
import { ResearchBlock } from './research'
import { Swatch } from './style'
import { ATTACH_LIMITS, AttachmentRef } from './attachments'
import { ThinkingBlock, ToolCallBlock, TurnBlock } from './blocks-stream'
import { Answer, Question } from './questions'
import { PaletteOption } from './brand-session'

const id = z.string().min(1)

export const FormField = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('text'),
    name: id,
    label: z.string(),
    placeholder: z.string().optional(),
    /** Prefilled value the agent found; the user may edit it (spec 024). */
    defaultValue: z.string().optional(),
  }),
  z.object({
    kind: z.literal('textarea'),
    name: id,
    label: z.string(),
    placeholder: z.string().optional(),
    defaultValue: z.string().optional(),
  }),
  z.object({
    kind: z.literal('select'),
    name: id,
    label: z.string(),
    options: z
      .array(
        z.object({
          value: z.string(),
          label: z.string(),
          /** Shown under the label; the style picker uses these two to preview a style. */
          description: z.string().optional(),
          swatch: Swatch.optional(),
        }),
      )
      .min(1),
    /** The option chosen when the form opens (a collection's brand kit). */
    defaultValue: z.string().optional(),
  }),
  z.object({
    kind: z.literal('toggle'),
    name: id,
    label: z.string(),
    /** The toggle starts on. */
    defaultOn: z.boolean().optional(),
  }),
])
export type FormField = z.infer<typeof FormField>

export const FormValues = z.record(z.string(), z.union([z.string(), z.boolean()]))
export type FormValues = z.infer<typeof FormValues>

/** One typed element of the chat (ADR 0011). Forms and buttons are drawn by the app and cost no tokens. */
export const MessageBlock = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('text'),
    at: Stamp,
    id,
    role: z.enum(['user', 'agent']),
    text: z.string(),
    /** Images sent with a user message (spec 026). Absent in older chats. */
    attachments: z.array(AttachmentRef).optional(),
    /** True while the agent still writes this text (spec 024). */
    streaming: z.boolean().optional(),
    /** When the agent finished writing this text. */
    endedAt: Stamp,
  }),
  ThinkingBlock,
  ToolCallBlock,
  TurnBlock,
  z.object({
    type: z.literal('form'),
    at: Stamp,
    id,
    title: z.string(),
    fields: z.array(FormField).min(1),
    submitLabel: z.string(),
    isSubmitted: z.boolean(),
    values: FormValues.optional(),
    /** Why the app refused the submitted values; empty or absent when there is no problem. */
    error: z.string().optional(),
    /** Where the prefilled values came from and how sure the agent is (spec 024). */
    note: z.string().optional(),
    /** True when the user answered in the message box instead; the form no longer waits (spec 024). */
    superseded: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('choices'),
    at: Stamp,
    id,
    prompt: z.string(),
    options: z.array(z.object({ id, label: z.string() })).min(1),
    allowMultiple: z.boolean(),
    selected: z.array(z.string()).optional(),
    /** True when the user answered in the message box instead (spec 024). */
    superseded: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('questions'),
    at: Stamp,
    id,
    title: z.string().optional(),
    questions: z.array(Question).min(1).max(4),
    /** Set once the user answered every question (spec 027). */
    answers: z.array(Answer).optional(),
    /** Why the app refused the answers; absent when there is no problem. */
    error: z.string().optional(),
    /** True when the user answered in the message box instead (spec 024). */
    superseded: z.boolean().optional(),
  }),
  z.object({
    type: z.literal('logo-concepts'),
    at: Stamp,
    id,
    /** The concept checkpoint of a brand kit session (spec 048): each concept is a stored logo candidate. */
    concepts: z
      .array(
        z.object({
          candidateId: z.string(),
          previewUrl: z.string(),
          label: z.string(),
          idea: z.string(),
        }),
      )
      .min(1)
      .max(3),
    /** The label of the concept Claude recommends. */
    recommended: z.string().optional(),
  }),
  z.object({
    type: z.literal('palette-options'),
    at: Stamp,
    id,
    /** 1 to 3 checked palettes of a brand kit session (spec 049); the colours are stored server side by palette id. */
    palettes: z.array(PaletteOption).min(1).max(3),
    /** The id of the palette the user applied. */
    chosen: z.string().optional(),
  }),
  z.object({
    type: z.literal('navigation'),
    at: Stamp,
    id,
    label: z.string(),
    target: z.enum(['voices', 'music', 'brand-kit']),
  }),
  z.object({
    type: z.literal('plan'),
    at: Stamp,
    id,
    title: z.string(),
    summary: z.string(),
    steps: z.array(z.object({ title: z.string(), detail: z.string().optional() })).min(1),
    decision: z.enum(['approved', 'changes-requested']).optional(),
  }),
  z.object({
    type: z.literal('progress'),
    at: Stamp,
    id,
    stage: RenderStage,
    state: z.enum(['queued', 'running', 'done', 'retrying', 'failed', 'cancelled', 'interrupted']),
    fraction: z.number().min(0).max(1).optional(),
    label: z.string().optional(),
    /** What is being made; absent for videos. Stills show an export title (spec 009). */
    media: Media.optional(),
  }),
  z.object({
    type: z.literal('voiceover'),
    at: Stamp,
    id,
    state: z.enum(['queued', 'running', 'done', 'failed', 'cancelled', 'interrupted']),
    /** Lines spoken so far and in all (spec 047). */
    done: z.number().int().min(0),
    total: z.number().int().min(0),
    /** 'speaking' while lines are made, 'finishing' while captions and the soundtrack are made. */
    phase: z.enum(['speaking', 'finishing']).optional(),
    startedAt: Stamp.optional(),
    endedAt: Stamp.optional(),
    /** Rough seconds left, from the measured speed; absent until two lines were measured. */
    etaSeconds: z.number().min(0).optional(),
    /** True when this computer makes speech slower than it plays. */
    slow: z.boolean().optional(),
    /** Plain text for the user: the slow-computer note, a failure, or what was made. */
    note: z.string().optional(),
    /** Length of the finished narration. */
    seconds: z.number().optional(),
  }),
  z.object({
    type: z.literal('result'),
    at: Stamp,
    id,
    stage: RenderStage,
    versionId: z.string(),
    /** Path relative to the generation folder; played through the app-media protocol (ADR 0016). */
    file: z.string(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    /** What `file` is: a video, or the first preview image of a still. */
    media: Media.optional(),
    /** Slides or PDF page previews, in order (stills). */
    files: z.array(z.string()).optional(),
    decision: z.enum(['approved', 'changes-requested']).optional(),
    /** True when a roll back removed this version (ADR 0010). */
    removed: z.boolean().optional(),
    /** What the design guards found before this draft was rendered (spec 007). */
    checks: Checks.optional(),
  }),
  ResearchBlock,
  z.object({ type: z.literal('version-note'), at: Stamp, id, text: z.string() }),
  z.object({ type: z.literal('error'), at: Stamp, id, message: z.string(), canRetry: z.boolean() }),
])
export type MessageBlock = z.infer<typeof MessageBlock>

/** What the user can send: free text, or an answer to a block the app drew. */
export const UserMessage = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('text'),
      text: z.string().trim(),
      /** Ids of staged images (spec 026). The text may be empty when images are sent. */
      attachments: z.array(z.uuid()).max(ATTACH_LIMITS.maxCount).optional(),
    })
    .refine((m) => m.text.length > 0 || (m.attachments?.length ?? 0) > 0, {
      message: 'Write a message or attach an image.',
    }),
  z.object({ kind: z.literal('form'), formId: id, values: FormValues }),
  z.object({ kind: z.literal('choice'), choicesId: id, selected: z.array(z.string()) }),
  z.object({ kind: z.literal('questions'), questionsId: id, answers: z.array(Answer).min(1) }),
  /** Brand kit session: apply a palette of a palette-options card. Colours are read from the session, never sent. */
  z.object({ kind: z.literal('palette'), optionsId: id, paletteId: id }),
  z.object({
    kind: z.literal('plan-decision'),
    planId: id,
    decision: z.enum(['approved', 'changes-requested']),
    note: z.string().optional(),
  }),
  z.object({
    kind: z.literal('result-decision'),
    resultId: id,
    decision: z.enum(['approved', 'changes-requested']),
    note: z.string().optional(),
  }),
])
export type UserMessage = z.infer<typeof UserMessage>
