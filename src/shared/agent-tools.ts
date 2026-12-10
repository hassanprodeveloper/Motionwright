import { z } from 'zod'
import { FormField } from './blocks'
import { Mood, ScriptLine } from './audio'
import { EditableSettings } from './generation'
import { brandSessionTools } from './brand-session'
import { HexColor } from './brand'
import { NOTE_LINE_MAX } from './design-brief'
import { ChapterInput } from './platform'
import { QUERY_MAX, QUERY_MIN } from './research'
import { AskQuestionsInput } from './questions'

/** Brand basics the agent can prefill or apply. Every value is optional; unknown stays absent (spec 024). */
export const BrandBasicsValues = z.object({
  primary: HexColor.optional(),
  accent: HexColor.optional(),
  headingFont: z.string().trim().min(1).max(60).optional(),
  bodyFont: z.string().trim().min(1).max(60).optional(),
  tone: z.string().trim().max(200).optional(),
  kitName: z.string().trim().max(60).optional(),
})
export type BrandBasicsValues = z.infer<typeof BrandBasicsValues>

/**
 * The agent's whole vocabulary (ADR 0011). It can do nothing outside these tools and its generation folder.
 * Build tools: write_files, render (the draft), make_voiceover and make_music (spec 008). The final render is done by the app after the user approves the draft.
 */
export const agentTools = {
  show_form: z.object({
    title: z.string(),
    fields: z.array(FormField).min(1),
    submitLabel: z.string().default('Send'),
    /** Where prefilled `defaultValue`s came from and how sure you are. */
    note: z.string().max(300).optional(),
  }),
  show_choices: z.object({
    prompt: z.string(),
    options: z.array(z.object({ id: z.string().min(1), label: z.string() })).min(2),
    allowMultiple: z.boolean().default(false),
  }),
  /** Pick-style questions with recommended options, one card (spec 027). */
  ask_questions: AskQuestionsInput,
  show_plan: z.object({
    title: z.string(),
    summary: z.string(),
    steps: z.array(z.object({ title: z.string(), detail: z.string().optional() })).min(1),
  }),
  open_panel: z.object({ panel: z.enum(['voices', 'music', 'brand-kit']) }),
  update_settings: z.object({ patch: EditableSettings.partial() }),
  record_decision: z.object({ text: z.string().min(1) }),
  record_feedback: z.object({ text: z.string().min(1) }),
  write_files: z.object({
    files: z.array(z.object({ path: z.string().min(1), content: z.string() })).min(1),
  }),
  ask_brand_basics: z.object({
    defaults: BrandBasicsValues.optional(),
    note: z.string().max(300).optional(),
  }),
  apply_brand: z.object({ values: BrandBasicsValues, save: z.boolean().default(false) }),
  render: z.object({}),
  /** Either `lines` (written for the ear, with delivery and pause per line) or a plain `script`; `lines` wins (spec 021). */
  make_voiceover: z.object({
    script: z.string().trim().min(1).optional(),
    lines: z.array(ScriptLine).min(1).max(120).optional(),
  }),
  make_music: z.object({ seconds: z.number().min(3).max(600), mood: Mood.default('calm') }),
  search_web: z.object({ query: z.string().trim().min(QUERY_MIN).max(QUERY_MAX) }),
  fetch_page: z.object({ url: z.string().trim().min(1) }),
  ...brandSessionTools,
  list_attachments: z.object({}),
  use_attachment: z.object({ id: z.uuid(), name: z.string().trim().min(1).max(60).optional() }),
  note_design: z.object({ text: z.string().trim().min(1).max(NOTE_LINE_MAX) }),
  check_platform_metadata: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    chapters: z.array(ChapterInput).optional(),
    videoSeconds: z.number().positive().optional(),
  }),
} as const

export type ToolName = keyof typeof agentTools
export const TOOL_NAMES = Object.keys(agentTools) as ToolName[]

export type ToolScope = 'generation' | 'brand-kit'
const BRAND_ONLY: readonly ToolName[] = [
  'analyze_logo',
  'propose_kit',
  'audit_logo',
  'propose_logo',
  'use_font',
  'suggest_palette',
  'tint_scale',
]
/** Only the brand kit session still uses these (spec 027): a generation asks with ask_questions. */
const SESSION_ONLY: readonly ToolName[] = ['show_choices']
/** In a brand kit session the agent has only these (spec 012); a generation never sees the logo and kit tools (it has read_site_brand and apply_brand, spec 024). */
const BRAND_SCOPE: readonly ToolName[] = [
  'show_form',
  'show_choices',
  'ask_questions',
  'record_decision',
  'read_site_brand',
  ...BRAND_ONLY,
]
export const toolsForScope = (scope: ToolScope): ToolName[] =>
  scope === 'brand-kit'
    ? [...BRAND_SCOPE]
    : TOOL_NAMES.filter((n) => !BRAND_ONLY.includes(n) && !SESSION_ONLY.includes(n))
export type ToolInput<T extends ToolName> = z.infer<(typeof agentTools)[T]>
